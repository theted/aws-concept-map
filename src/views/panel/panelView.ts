import { clampStep, findTour } from '../../data/tours';
import type { AppContext } from '../../state/context';
import type { AppState, ExamId } from '../../types';
import { closestWithData } from '../../utils/dom';
import { compareListView, comparisonView } from './compareView';
import { exploreView } from './exploreView';
import { practiceView } from './practiceView';
import { serviceView } from './serviceView';
import { storiesView } from './storiesView';
import { tourView } from './tourView';

/** `browse` is a mode's start page; everything else is something the user opened. */
export type PanelMode = 'browse' | 'service' | 'tour' | 'comparison' | 'quiz';

export interface PanelCallbacks {
  onSelect: (id: string) => void;
  onTour: (id: string, step: number) => void;
  onComparison: (id: string) => void;
  onExam: (id: ExamId) => void;
  onStep: (step: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
  onPractice: () => void;
  onStartQuiz: () => void;
  onHint: () => void;
  onReveal: () => void;
  onNextQuestion: () => void;
  onFocusEdge: (id: string | null) => void;
}

export interface PanelView {
  render: (state: AppState) => void;
}

export const panelMode = ({ selected, tour, comparison, quiz, mode }: AppState): PanelMode => {
  if (selected) return 'service';
  if (tour) return 'tour';
  if (comparison) return 'comparison';
  return quiz && mode === 'practice' ? 'quiz' : 'browse';
};

/** Identity of what the panel shows; it only re-renders when this changes. */
const contentKey = (state: AppState): string => {
  const { selected, tour, comparison, quiz, mode, grouping, exam } = state;
  switch (panelMode(state)) {
    case 'service':
      return `service:${selected}`;
    case 'tour':
      return `tour:${tour?.id}:${tour?.step}`;
    case 'comparison':
      return `comparison:${comparison}`;
    case 'quiz':
      return `quiz:${quiz?.order.join()}:${quiz?.index}:${quiz?.picked}:${quiz?.hint}`;
    default:
      return `browse:${mode}:${grouping}:${exam}`;
  }
};

const browseView = (state: AppState, ctx: AppContext): string => {
  if (state.mode === 'stories') return storiesView(ctx);
  if (state.mode === 'compare') return compareListView(ctx);
  return state.mode === 'practice' ? practiceView(state, ctx) : exploreView(state, ctx);
};

const contentFor = (state: AppState, ctx: AppContext): string => {
  if (state.selected && ctx.services[state.selected]) return serviceView(state.selected, state, ctx);
  const tour = findTour(ctx.tours, state.tour?.id);
  if (tour && state.tour) return tourView(tour, clampStep(tour, state.tour.step), ctx);
  const comparison = ctx.comparisons.find(({ id }) => id === state.comparison);
  return comparison ? comparisonView(comparison, ctx) : browseView(state, ctx);
};

/** Same story or same start page: keep the reader's scroll position. */
const sameSubject = (a: string, b: string): boolean => {
  const subject = (key: string): string => key.split(':').slice(0, 2).join(':');
  return subject(a) === subject(b) && !a.startsWith('quiz');
};

export const createPanelView = (root: HTMLElement, ctx: AppContext, callbacks: PanelCallbacks): PanelView => {
  let renderedKey = '';

  const actions: Record<string, () => void> = {
    close: callbacks.onClose,
    next: callbacks.onNext,
    prev: callbacks.onPrev,
    practice: callbacks.onPractice,
    'start-quiz': callbacks.onStartQuiz,
    hint: callbacks.onHint,
    reveal: callbacks.onReveal,
    'next-question': callbacks.onNextQuestion,
  };

  /** Checked in order, so an element with both a tour and a step opens the tour at that step. */
  const targets: [string, (value: string, el: HTMLElement) => void][] = [
    ['action', (value) => actions[value]?.()],
    ['tour', (value, el) => callbacks.onTour(value, Number(el.dataset.step ?? 0))],
    ['comparison', (value) => callbacks.onComparison(value)],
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
    const key = contentKey(state);
    root.dataset.mode = panelMode(state);
    if (key === renderedKey) return;

    const scroll = sameSubject(renderedKey, key) ? root.scrollTop : 0;
    // Re-rendering drops the pressed button; keep keyboard users on the same control.
    const focused = root.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.action : undefined;
    renderedKey = key;
    root.innerHTML = contentFor(state, ctx);
    root.scrollTop = scroll;
    if (focused) root.querySelector<HTMLElement>(`[data-action="${focused}"]`)?.focus({ preventScroll: true });
    root.querySelector('.step.is-current')?.scrollIntoView({ block: 'nearest' });
  };

  return { render };
};
