import { findComparison } from '../data/comparisons';
import { describeConnection, edgeId } from '../data/graph';
import { clampStep, findTour, tourLinks } from '../data/tours';
import { stopsOf } from '../data/ways';
import type { AppState, Connection, Question, Quiz, RelationType, Tour } from '../types';
import type { AppContext } from './context';
import { activeQuestion } from './quiz';
import { shownWay } from './trip';

export type EdgeKind = RelationType | 'tour';
export type EdgeEmphasis = 'focus' | 'normal' | 'faint';

export interface EdgeSpec {
  id: string;
  from: string;
  to: string;
  kind: EdgeKind;
  emphasis: EdgeEmphasis;
  label?: string;
  /** Set on the legs of a trip: they are drawn one after the other, in the direction of travel */
  leg?: { order: number; againstArrow: boolean };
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
  /** Left out because the exam filter excludes it, or because only a trip is shown */
  hidden: boolean;
  /** Practice: the right answer, or the user's wrong pick */
  verdict: 'right' | 'wrong' | null;
  /** 1-based number of a tour step or a stop on a trip */
  step: number | null;
}

type Decorate = (id: string) => Partial<TileStatus>;

export interface Scene {
  decorate: Decorate;
  edges: EdgeSpec[];
}

const EMPHASIS_RANK: Record<EdgeEmphasis, number> = { faint: 0, normal: 1, focus: 2 };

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
export const openGroup = (state: AppState, ctx: AppContext): string[] => {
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

/** Numbered stops, and the lines between them. Until both ends are picked every tile stays readable. */
const tripScene = (state: AppState, ctx: AppContext): Scene => {
  const way = shownWay(state, ctx) ?? [];
  const ends = [state.trip?.from, state.trip?.to];
  const stops = way.length ? stopsOf(way) : ends.slice(0, 1);
  const isPicking = ends.some((end) => !end);
  return {
    decorate: (id) => ({
      selected: ends.includes(id),
      preview: isPicking && id === state.hovered,
      dimmed: !isPicking && !stops.includes(id),
      step: stops.includes(id) ? stops.indexOf(id) + 1 : null,
    }),
    edges: way.map(({ connection, forward }, order) => ({
      ...toEdge(connection, state.focusedEdge === edgeId(connection) ? 'focus' : 'normal', ctx),
      // Its own id: the same line may be on the map already, but not as a leg.
      id: `leg:${order}:${edgeId(connection)}`,
      leg: { order, againstArrow: !forward },
    })),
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

/** What the tiles and lines say depends on the top layer of what is open. */
export const sceneFor = (state: AppState, ctx: AppContext): Scene => {
  if (!state.selected) {
    const tour = findTour(ctx.tours, state.tour?.id);
    if (tour && state.tour) return tourScene(tour, state.tour.step);
    const group = openGroup(state, ctx);
    if (group.length > 0) return groupScene(group, state, ctx);
    if (state.trip) return tripScene(state, ctx);
    const question = activeQuestion(state, ctx);
    if (question && state.quiz) return quizScene(question, state.quiz, ctx);
  }
  return relationScene(state, ctx);
};
