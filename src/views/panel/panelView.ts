import { findComparison } from '../../data/comparisons';
import { clampStep, findTour } from '../../data/tours';
import type { AppContext } from '../../state/context';
import { viewStatus } from '../../state/packs';
import type { AppState, ExamId } from '../../types';
import { closestWithData } from '../../utils/dom';
import { compareListView, comparisonView } from './compareView';
import { conceptListView, conceptView } from './conceptsView';
import { exploreView } from './exploreView';
import { practiceView } from './practiceView';
import { serviceView } from './serviceView';
import { storiesView } from './storiesView';
import { tourView } from './tourView';
import { tripView } from './tripView';
import { failedView, loadingView } from './waitingView';

/** `browse` is a mode's start page; everything else is something the user opened. */
export type PanelMode = 'browse' | 'service' | 'tour' | 'comparison' | 'concept' | 'trip' | 'quiz';

export interface PanelCallbacks {
  onSelect: (id: string) => void;
  onTour: (id: string, step: number) => void;
  onComparison: (id: string) => void;
  onConcept: (id: string) => void;
  /** Both ends as in the URL, such as `lambda.dynamodb` */
  onTrip: (ends: string) => void;
  onWay: (way: number) => void;
  onWholeMap: () => void;
  onAllTypes: () => void;
  onExam: (id: ExamId) => void;
  onStep: (step: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
  onConcepts: () => void;
  onPractice: () => void;
  onForgetMixups: () => void;
  onStartQuiz: () => void;
  onHint: () => void;
  onReveal: () => void;
  onNextQuestion: () => void;
  onFocusEdge: (id: string | null) => void;
  onReload: () => void;
}

export interface PanelView {
  render: (state: AppState) => void;
}

export const panelMode = ({ selected, tour, comparison, concept, trip, quiz, mode }: AppState): PanelMode => {
  if (selected) return 'service';
  if (tour) return 'tour';
  if (comparison) return 'comparison';
  if (concept) return 'concept';
  if (trip) return 'trip';
  return quiz && mode === 'practice' ? 'quiz' : 'browse';
};

/** Identity of what the panel shows; it only re-renders when this changes. */
const contentKey = (state: AppState): string => {
  const { selected, tour, comparison, concept, trip, quiz, mode, grouping, exam, mixups } = state;
  switch (panelMode(state)) {
    case 'service':
      return `service:${selected}`;
    case 'tour':
      return `tour:${tour?.id}:${tour?.step}`;
    case 'comparison':
      return `comparison:${comparison}`;
    case 'concept':
      return `concept:${concept}:${exam}`;
    case 'trip':
      return `trip:${trip?.from}.${trip?.to}:${trip?.way}:${state.wholeMap}:${exam}:${state.hiddenTypes.join()}`;
    case 'quiz':
      return `quiz:${quiz?.order.join()}:${quiz?.index}:${quiz?.picked}:${quiz?.hint}`;
    default:
      return `browse:${mode}:${grouping}:${exam}:${Object.keys(mixups).join()}`;
  }
};

const browseView = (state: AppState, ctx: AppContext): string => {
  if (state.mode === 'concepts') return conceptListView(state, ctx);
  if (state.mode === 'stories') return storiesView(ctx);
  if (state.mode === 'compare') return compareListView(state, ctx);
  return state.mode === 'practice' ? practiceView(state, ctx) : exploreView(state, ctx);
};

const contentFor = (state: AppState, ctx: AppContext): string => {
  if (state.selected && ctx.services[state.selected]) return serviceView(state.selected, state, ctx);
  const tour = findTour(ctx.tours, state.tour?.id);
  if (tour && state.tour) return tourView(tour, clampStep(tour, state.tour.step), ctx);
  const comparison = findComparison(ctx, state.comparison);
  if (comparison) return comparisonView(comparison, ctx);
  const concept = ctx.concepts.find(({ id }) => id === state.concept);
  if (concept) return conceptView(concept, state, ctx);
  return state.trip ? tripView(state.trip, state, ctx) : browseView(state, ctx);
};

const VIEWS = { ready: contentFor, loading: loadingView, failed: failedView };

/** Same story or same start page: keep the reader's scroll position. */
const sameSubject = (a: string, b: string): boolean => {
  const subject = (key: string): string => key.split(':').slice(0, 2).join(':');
  return subject(a) === subject(b) && !a.startsWith('quiz');
};

/**
 * Re-rendering drops the control that held focus, which would send a keyboard user back to the top
 * of the page. Returns where to put them instead: the same control, else what comes next.
 */
const focusTarget = (root: HTMLElement, { action, step }: DOMStringMap): HTMLElement => {
  const selectors = [
    action && `[data-action="${action}"]:not([disabled])`,
    step && `[data-step="${step}"]`,
    '[data-action="next-question"]',
    '.panel-title, .quiz-prompt',
  ];
  const found = selectors.map((selector) => (selector ? root.querySelector<HTMLElement>(selector) : null)).find(Boolean);
  const target = found ?? root;
  // Headings take focus only when it is put there.
  if (!target.matches('button, a, summary')) target.tabIndex = -1;
  return target;
};

export const createPanelView = (root: HTMLElement, ctx: AppContext, callbacks: PanelCallbacks): PanelView => {
  let renderedKey = '';
  /** Where the reader was on each start page, so "back" returns to the same place in a long list. */
  const places = new Map<string, { scroll: number; open: string[] }>();

  const rememberPlace = (): void => {
    if (!renderedKey.startsWith('browse')) return;
    const open = [...root.querySelectorAll('details[open][id]')].map(({ id }) => id);
    places.set(renderedKey, { scroll: root.scrollTop, open });
  };

  const actions: Record<string, () => void> = {
    close: callbacks.onClose,
    next: callbacks.onNext,
    prev: callbacks.onPrev,
    concepts: callbacks.onConcepts,
    practice: callbacks.onPractice,
    'forget-mixups': callbacks.onForgetMixups,
    'start-quiz': callbacks.onStartQuiz,
    hint: callbacks.onHint,
    reveal: callbacks.onReveal,
    reload: callbacks.onReload,
    'next-question': callbacks.onNextQuestion,
    'whole-map': callbacks.onWholeMap,
    'all-types': callbacks.onAllTypes,
  };

  /** Checked in order, so an element with both a tour and a step opens the tour at that step. */
  const targets: [string, (value: string, el: HTMLElement) => void][] = [
    ['action', (value) => actions[value]?.()],
    ['tour', (value, el) => callbacks.onTour(value, Number(el.dataset.step ?? 0))],
    ['comparison', (value) => callbacks.onComparison(value)],
    ['concept', (value) => callbacks.onConcept(value)],
    ['trip', (value) => callbacks.onTrip(value)],
    ['way', (value) => callbacks.onWay(Number(value))],
    ['exam', (value) => callbacks.onExam(value as ExamId)],
    ['step', (value) => callbacks.onStep(Number(value))],
    ['service', (value) => callbacks.onSelect(value)],
  ];

  root.addEventListener('click', (event) => {
    for (const [attr, handle] of targets) {
      const el = closestWithData(event.target, attr);
      const value = el?.dataset[attr];
      if (el && value) return handle(value, el);
    }
  });

  // Hovering or focusing a relationship row spotlights that edge on the map.
  const edgeOf = (event: Event): string | null => closestWithData(event.target, 'edge')?.dataset.edge ?? null;
  root.addEventListener('pointerover', (event) => callbacks.onFocusEdge(edgeOf(event)));
  root.addEventListener('pointerleave', () => callbacks.onFocusEdge(null));
  root.addEventListener('focusin', (event) => callbacks.onFocusEdge(edgeOf(event)));
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget as Node | null)) callbacks.onFocusEdge(null);
  });

  const render = (state: AppState): void => {
    const status = viewStatus(state, ctx);
    const key = status === 'ready' ? contentKey(state) : `${status}:${contentKey(state)}`;
    root.dataset.mode = panelMode(state);
    if (key === renderedKey) return;

    rememberPlace();
    const place = places.get(key);
    const scroll = sameSubject(renderedKey, key) ? root.scrollTop : (place?.scroll ?? 0);
    const focused = root.contains(document.activeElement) ? { ...(document.activeElement as HTMLElement).dataset } : null;
    renderedKey = key;
    root.innerHTML = VIEWS[status](state, ctx);
    place?.open.forEach((id) => root.querySelector(`#${id}`)?.setAttribute('open', ''));
    root.scrollTop = scroll;
    if (focused) focusTarget(root, focused).focus({ preventScroll: true });
    root.querySelector('.step.is-current')?.scrollIntoView({ block: 'nearest' });
  };

  return { render };
};
