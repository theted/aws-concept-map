import { GROUPINGS } from '../config/groupings';
import { findComparison } from '../data/comparisons';
import { describeConnection, edgeId } from '../data/graph';
import { searchServices } from '../data/search';
import { clampStep, findTour, tourLinks } from '../data/tours';
import type { AppState, Connection, GroupingId, Question, Quiz, RelationType, Tour } from '../types';
import type { AppContext } from './context';
import { activeQuestion } from './quiz';

export type EdgeKind = RelationType | 'tour';
export type EdgeEmphasis = 'focus' | 'normal' | 'faint';

export interface EdgeSpec {
  id: string;
  from: string;
  to: string;
  kind: EdgeKind;
  emphasis: EdgeEmphasis;
  label?: string;
}

export interface TileStatus {
  /** Selected service, or the current tour step */
  selected: boolean;
  /** Hover/keyboard preview center when nothing is selected */
  preview: boolean;
  relation: RelationType | null;
  dimmed: boolean;
  /** Faded by the search query */
  filtered: boolean;
  /** Left out because the exam filter excludes it */
  hidden: boolean;
  /** Practice: the right answer, or the user's wrong pick */
  verdict: 'right' | 'wrong' | null;
  /** 1-based tour step number */
  step: number | null;
}

export interface MapViewModel {
  grouping: GroupingId;
  /** Service id → zone id in the current grouping */
  zones: Map<string, string>;
  tiles: Map<string, TileStatus>;
  edges: EdgeSpec[];
}

type Decorate = (id: string) => Partial<TileStatus>;

interface Scene {
  decorate: Decorate;
  edges: EdgeSpec[];
}

const EMPHASIS_RANK: Record<EdgeEmphasis, number> = { faint: 0, normal: 1, focus: 2 };

const BASE_STATUS: TileStatus = {
  selected: false,
  preview: false,
  relation: null,
  dimmed: false,
  filtered: false,
  hidden: false,
  verdict: null,
  step: null,
};

/** Merges edge lists by id, keeping the strongest emphasis. */
const mergeEdges = (edges: EdgeSpec[]): EdgeSpec[] => [
  ...edges
    .reduce((acc, edge) => {
      const existing = acc.get(edge.id);
      return !existing || EMPHASIS_RANK[edge.emphasis] > EMPHASIS_RANK[existing.emphasis]
        ? acc.set(edge.id, edge)
        : acc;
    }, new Map<string, EdgeSpec>())
    .values(),
];

const toEdge = (connection: Connection, emphasis: EdgeEmphasis, ctx: AppContext): EdgeSpec => ({
  id: edgeId(connection),
  from: connection.from,
  to: connection.to,
  kind: connection.type,
  emphasis,
  ...(emphasis === 'focus' && { label: describeConnection(connection, ctx.services) }),
});

const tourScene = (tour: Tour, position: number): Scene => {
  const current = clampStep(tour, position);
  // Reversed so the first visit wins when a service appears twice.
  const stepOf = new Map(tour.steps.map(({ service }, i) => [service, i + 1] as const).reverse());
  return {
    decorate: (id) => ({
      selected: tour.steps[current].service === id,
      dimmed: !stepOf.has(id),
      step: stepOf.get(id) ?? null,
    }),
    edges: tourLinks(tour).map(({ from, to, step }) => ({
      id: `tour:${from}->${to}`,
      from,
      to,
      kind: 'tour',
      emphasis: step === current ? 'focus' : step < current ? 'normal' : 'faint',
    })),
  };
};

/** What a comparison or concept is about: a set of tiles rather than a path through them. */
const openGroup = (state: AppState, ctx: AppContext): string[] => {
  const group = findComparison(ctx, state.comparison) ?? ctx.concepts.find(({ id }) => id === state.concept);
  return group?.services.map(({ service }) => service) ?? [];
};

/** Shows the tiles and how they relate to each other; hovering one still previews it. */
const groupScene = (group: readonly string[], state: AppState, ctx: AppContext): Scene => {
  const ids = new Set(group);
  const among = ctx.connections.filter(
    ({ from, to, type }) => ids.has(from) && ids.has(to) && !state.hiddenTypes.includes(type)
  );
  return {
    decorate: (id) => ({ dimmed: !ids.has(id), preview: ids.has(id) }),
    edges: among.map((c) => toEdge(c, [c.from, c.to].includes(state.hovered ?? '') ? 'focus' : 'normal', ctx)),
  };
};

/** No link previews here: they would give the answer away. */
const quizScene = (question: Question, quiz: Quiz, ctx: AppContext): Scene => {
  const category = ctx.services[question.service].category;
  const answered = quiz.picked !== null;
  return {
    decorate: (id) => {
      const right = answered && id === question.service;
      const wrong = answered && id === quiz.picked && !right;
      return {
        verdict: right ? 'right' : wrong ? 'wrong' : null,
        dimmed: answered ? !right && !wrong : quiz.hint && ctx.services[id].category !== category,
      };
    },
    edges: [],
  };
};

const relationEdges = (state: AppState, ctx: AppContext): EdgeSpec[] => {
  const visible = (c: Connection): boolean => !state.hiddenTypes.includes(c.type);
  const focus = state.selected ?? state.hovered;
  const background = state.showAllEdges ? ctx.connections.filter(visible).map((c) => toEdge(c, 'faint', ctx)) : [];
  const around = focus
    ? ctx.graph.relationsOf(focus).map(({ connection }) => connection).filter(visible).map((c) => toEdge(c, 'normal', ctx))
    : [];
  // Hovering a neighbor of the selected service, or a row in the panel, spotlights that one link.
  const hoveredPair =
    state.selected && state.hovered && state.hovered !== state.selected
      ? ctx.graph.between(state.selected, state.hovered).filter(visible)
      : [];
  const panelFocus = ctx.connections.filter((c) => edgeId(c) === state.focusedEdge);
  const spotlight = [...hoveredPair, ...panelFocus].map((c) => toEdge(c, 'focus', ctx));

  return mergeEdges([...background, ...around, ...spotlight]);
};

const relationScene = (state: AppState, ctx: AppContext): Scene => {
  const focus = state.selected ?? state.hovered;
  const neighbors = focus
    ? new Map([...ctx.graph.neighborTypes(focus)].filter(([, type]) => !state.hiddenTypes.includes(type)))
    : new Map<string, RelationType>();
  return {
    decorate: (id) => ({
      selected: id === state.selected,
      preview: !state.selected && id === state.hovered,
      relation: neighbors.get(id) ?? null,
      dimmed: !!focus && id !== focus && !neighbors.has(id),
    }),
    edges: relationEdges(state, ctx),
  };
};

const sceneFor = (state: AppState, ctx: AppContext): Scene => {
  if (!state.selected) {
    const tour = findTour(ctx.tours, state.tour?.id);
    if (tour && state.tour) return tourScene(tour, state.tour.step);
    const group = openGroup(state, ctx);
    if (group.length > 0) return groupScene(group, state, ctx);
    const question = activeQuestion(state, ctx);
    if (question && state.quiz) return quizScene(question, state.quiz, ctx);
  }
  return relationScene(state, ctx);
};

/** Services the user is working with stay on the map even when the exam filter excludes them. */
const pinnedServices = (state: AppState, ctx: AppContext): string[] => [
  ...(state.selected ? [state.selected] : []),
  ...(findTour(ctx.tours, state.tour?.id)?.steps.map(({ service }) => service) ?? []),
  ...openGroup(state, ctx),
];

export const deriveMapView = (state: AppState, ctx: AppContext): MapViewModel => {
  const exam = ctx.exams.find(({ id }) => id === state.exam);
  const inScope = exam && new Set([...exam.services, ...pinnedServices(state, ctx)]);
  const isHidden = (id: string): boolean => !!inScope && !inScope.has(id);

  const matches = new Set(searchServices(ctx.services, ctx.pages, state.query));
  const isFiltered = (id: string): boolean => state.query.trim() !== '' && !matches.has(id);

  const { zoneOf } = GROUPINGS[state.grouping];
  const { decorate, edges } = sceneFor(state, ctx);
  const entries = Object.entries(ctx.services);

  return {
    grouping: state.grouping,
    zones: new Map(entries.map(([id, service]) => [id, zoneOf(id, service, ctx.exams)])),
    tiles: new Map(
      entries.map(([id]) => [
        id,
        { ...BASE_STATUS, ...decorate(id), filtered: isFiltered(id), hidden: isHidden(id) },
      ])
    ),
    edges: edges.filter(({ from, to }) => !isHidden(from) && !isHidden(to)),
  };
};
