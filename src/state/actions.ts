import { clampStep, findTour } from '../data/tours';
import type { AppState, ExamId, GroupingId, Mode, Tour } from '../types';
import type { AppContext } from './context';
import { recordAnswer } from './mixups';
import { activeQuestion, answer, createQuiz, currentQuestion, nextQuestion } from './quiz';

/** State transitions as pure patch builders, so views stay free of business rules. */

type Transition = (state: AppState) => Partial<AppState>;

/** Opens a service on top of whatever the panel shows; that stays underneath. */
export const selectService = (id: string | null): Partial<AppState> => ({
  selected: id,
  focusedEdge: null,
  guideOpen: false,
});

const LAYERS_CLOSED: Partial<AppState> = { selected: null, tour: null, comparison: null, concept: null, focusedEdge: null };

export const startTour = (id: string, step = 0): Partial<AppState> => ({
  ...LAYERS_CLOSED,
  mode: 'stories',
  tour: { id, step },
  guideOpen: false,
});

export const openComparison = (id: string): Partial<AppState> => ({
  ...LAYERS_CLOSED,
  mode: 'compare',
  comparison: id,
  guideOpen: false,
});

export const openConcept = (id: string): Partial<AppState> => ({
  ...LAYERS_CLOSED,
  mode: 'concepts',
  concept: id,
  guideOpen: false,
});

/** Switches the panel to a mode's start page. A quiz in progress survives a visit elsewhere. */
export const setMode = (mode: Mode): Partial<AppState> => ({ ...LAYERS_CLOSED, mode, guideOpen: true });

/** Closes the top layer only: a service first, then the concept, tour, comparison or quiz below it. */
export const closeTop: Transition = (state) => {
  if (state.selected) return selectService(null);
  if (state.tour || state.comparison || state.concept) return { ...LAYERS_CLOSED, guideOpen: false };
  return { ...(state.mode === 'practice' && { quiz: null }), guideOpen: false };
};

export const goToStep =
  (tours: readonly Tour[], step: number): Transition =>
  (state) => {
    const tour = findTour(tours, state.tour?.id);
    return tour ? { selected: null, tour: { id: tour.id, step: clampStep(tour, step) } } : {};
  };

export const stepBy =
  (tours: readonly Tour[], delta: number): Transition =>
  (state) =>
    goToStep(tours, (state.tour?.step ?? 0) + delta)(state);

export const startQuiz = (order: readonly number[]): Partial<AppState> => ({
  ...LAYERS_CLOSED,
  mode: 'practice',
  quiz: createQuiz(order),
  guideOpen: true,
});

export const answerQuiz =
  (ctx: AppContext, picked: string): Transition =>
  ({ quiz, mixups }) => {
    const question = currentQuestion(quiz, ctx.questions);
    // Only the first pick counts, for the list of mix-ups as for the score.
    if (!quiz || !question || quiz.picked !== null) return {};
    return { quiz: answer(quiz, ctx.questions, picked), mixups: recordAnswer(mixups, question.service, picked) };
  };

export const forgetMixups: Partial<AppState> = { mixups: {} };

export const showHint: Transition = ({ quiz }) => (quiz ? { quiz: { ...quiz, hint: true } } : {});

export const advanceQuiz: Transition = ({ quiz }) => (quiz ? { quiz: nextQuestion(quiz) } : {});

/** What a click on a tile means depends on what the user is doing. */
export const activateTile =
  (ctx: AppContext, id: string): Transition =>
  (state) => {
    if (activeQuestion(state, ctx) && state.quiz?.picked === null) return answerQuiz(ctx, id)(state);

    const tour = state.selected ? undefined : findTour(ctx.tours, state.tour?.id);
    const step = tour?.steps.findIndex(({ service }) => service === id) ?? -1;
    if (tour && step >= 0) return { tour: { id: tour.id, step } };

    return selectService(state.selected === id ? null : id);
  };

export const setGrouping = (grouping: GroupingId): Partial<AppState> => ({ grouping });

/** Ends a running quiz: its questions may ask for tiles the new filter hides. */
export const setExam = (exam: ExamId | null): Partial<AppState> => ({ exam, quiz: null });

export const toggleRelationType =
  (type: AppState['hiddenTypes'][number]): Transition =>
  (state) => ({
    hiddenTypes: state.hiddenTypes.includes(type)
      ? state.hiddenTypes.filter((t) => t !== type)
      : [...state.hiddenTypes, type],
  });
