import { CATEGORIES } from '../../config/categories';
import { QUIZ_LENGTH } from '../../config/constants';
import { QUESTION_GOALS } from '../../config/facets';
import type { AppContext } from '../../state/context';
import { currentQuestion, isFinished, questionPool } from '../../state/quiz';
import type { AppState, Question, Quiz } from '../../types';
import { esc } from '../../utils/dom';
import { serviceLink, serviceName, topbar } from './fragments';
import { mixupsSection } from './mixupsView';
import { serviceWarning } from './noticeView';

const startView = ({ exam: examId, mixups }: AppState, ctx: AppContext): string => {
  const exam = ctx.exams.find(({ id }) => id === examId);
  const pool = questionPool(ctx, examId).length;
  return `
    <div class="panel-body">
      ${topbar('Practice', 'Close practice')}
      <h2 class="panel-title">Find the right service</h2>
      <p class="lead">Read a scenario, then answer by selecting a tile on the map. A round has ${Math.min(QUIZ_LENGTH, pool)} questions.</p>
      <p class="prose">${
        exam
          ? `Drawn from ${pool} questions with services in scope for ${esc(exam.name)}.`
          : `Drawn from ${pool} questions. Choose an exam above the map to narrow them down.`
      }</p>
      <div class="button-row"><button type="button" class="btn btn--primary" data-action="start-quiz">Start a round</button></div>
      ${mixupsSection(mixups, ctx)}
    </div>`;
};

const verdictText = (question: Question, { picked }: Quiz, ctx: AppContext): string => {
  if (picked === question.service) return 'Correct';
  return picked ? `Not ${serviceName(picked, ctx)}` : 'The answer';
};

const answerHtml = (question: Question, quiz: Quiz, ctx: AppContext): string => {
  const correct = quiz.picked === question.service;
  const isLast = quiz.index === quiz.order.length - 1;
  return `
    <div class="verdict verdict--${correct ? 'right' : 'wrong'}" role="status">
      <p class="verdict-title">${verdictText(question, quiz, ctx)}</p>
      ${serviceLink(question.service, ctx)}
      <p>${esc(question.why)}</p>
      ${serviceWarning(question.service, ctx)}
    </div>
    <div class="button-row">
      <button type="button" class="btn btn--primary" data-action="next-question">${isLast ? 'See result' : 'Next question'}</button>
    </div>`;
};

const promptHtml = (question: Question, { hint }: Quiz, ctx: AppContext): string => `
  <p class="prose quiz-cue">${
    hint
      ? `It belongs to ${esc(CATEGORIES[ctx.services[question.service].category].label)}. Those tiles stay bright.`
      : 'Select the best service on the map.'
  }</p>
  <div class="button-row">
    <button type="button" class="btn" data-action="hint" ${hint ? 'disabled' : ''}>Give me a hint</button>
    <button type="button" class="btn" data-action="reveal">Show the answer</button>
  </div>`;

const questionView = (question: Question, quiz: Quiz, ctx: AppContext): string => `
  <div class="panel-body">
    ${topbar(`Question ${quiz.index + 1} of ${quiz.order.length}`, 'End this round')}
    <div class="progress" aria-hidden="true"><span style="width:${((quiz.index + (quiz.picked === null ? 0 : 1)) / quiz.order.length) * 100}%"></span></div>
    <p class="quiz-goal">${esc(QUESTION_GOALS[question.goal])}</p>
    <h2 class="quiz-prompt">${esc(question.prompt)}</h2>
    ${quiz.picked === null ? promptHtml(question, quiz, ctx) : answerHtml(question, quiz, ctx)}
  </div>`;

const resultView = ({ order, missed }: Quiz, { mixups }: AppState, ctx: AppContext): string => {
  const right = order.length - missed.length;
  const review = missed
    .map((index) => ctx.questions[index])
    .map(({ prompt, service }) => `<li class="clue"><p>${esc(prompt)}</p>${serviceLink(service, ctx)}</li>`)
    .join('');
  return `
    <div class="panel-body">
      ${topbar('Result', 'Close practice')}
      <h2 class="panel-title">${right} of ${order.length} correct</h2>
      <p class="lead">${missed.length ? 'Read up on the ones you missed. Selecting a service opens its page.' : 'A clean round. Try another, or switch to a harder exam.'}</p>
      ${review ? `<ul class="clues clues--review">${review}</ul>` : ''}
      <div class="button-row"><button type="button" class="btn btn--primary" data-action="start-quiz">Start another round</button></div>
      ${mixupsSection(mixups, ctx)}
    </div>`;
};

export const practiceView = (state: AppState, ctx: AppContext): string => {
  const { quiz } = state;
  if (!quiz) return startView(state, ctx);
  const question = currentQuestion(quiz, ctx.questions);
  return isFinished(quiz) || !question ? resultView(quiz, state, ctx) : questionView(question, quiz, ctx);
};
