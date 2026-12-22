import type { AppState, ExamId, Question, Quiz } from '../types';
import type { AppContext } from './context';

/** Practice rounds: scenario questions answered by picking a tile. Pure, so shuffling is injected. */

export const questionPool = ({ questions, exams }: AppContext, examId: ExamId | null): number[] => {
  const exam = exams.find(({ id }) => id === examId);
  return questions.map((_, i) => i).filter((i) => !exam || exam.services.includes(questions[i].service));
};

/** Fisher–Yates, without touching the input. */
export const shuffle = <T>(items: readonly T[], random: () => number = Math.random): T[] =>
  items.reduce<T[]>((acc, item, i) => {
    const j = Math.floor(random() * (i + 1));
    acc[i] = acc[j];
    acc[j] = item;
    return acc;
  }, []);

export const createQuiz = (order: readonly number[]): Quiz => ({
  order,
  index: 0,
  picked: null,
  hint: false,
  missed: [],
});

export const isFinished = (quiz: Quiz): boolean => quiz.index >= quiz.order.length;

export const currentQuestion = (quiz: Quiz | null, questions: readonly Question[]): Question | null =>
  quiz && !isFinished(quiz) ? questions[quiz.order[quiz.index]] : null;

/** The question being played. An open service or another mode pauses the quiz. */
export const activeQuestion = (state: AppState, ctx: AppContext): Question | null =>
  state.mode === 'practice' && !state.selected ? currentQuestion(state.quiz, ctx.questions) : null;

/** `picked` is a service id, or '' to reveal the answer. Only the first pick counts. */
export const answer = (quiz: Quiz, questions: readonly Question[], picked: string): Quiz => {
  const question = currentQuestion(quiz, questions);
  if (!question || quiz.picked !== null) return quiz;
  const missed = picked === question.service ? quiz.missed : [...quiz.missed, quiz.order[quiz.index]];
  return { ...quiz, picked, missed };
};

export const nextQuestion = (quiz: Quiz): Quiz => ({ ...quiz, index: quiz.index + 1, picked: null, hint: false });

/** Where to look for the answer without giving it away: the first visible tile of its category. */
export const firstOfCategory = ({ services, exams }: AppContext, examId: ExamId | null, id: string): string => {
  const exam = exams.find((e) => e.id === examId);
  const isCandidate = (other: string): boolean =>
    services[other].category === services[id].category && (!exam || exam.services.includes(other));
  return Object.keys(services).find(isCandidate) ?? id;
};
