import { GROUPINGS } from '../../config/groupings';
import { RELATION_TYPE_IDS } from '../../config/relations';
import type { AppContext } from '../../state/context';
import type { AppState, Exam } from '../../types';
import { esc } from '../../utils/dom';
import { legendItem, section, statusCallout, topbar } from './fragments';
import { closuresSection } from './noticeView';

const examRow = ({ id, name, code, focus }: Exam): string => `
  <li>
    <button type="button" class="exam-row" data-exam="${id}">
      <span class="exam-name">${esc(name)}</span>
      <span class="exam-meta">${esc(code)}</span>
      <span class="exam-focus">${esc(focus)}</span>
    </button>
  </li>`;

const examPicker = ({ exams }: AppContext): string => {
  const levels = [...new Set(exams.map(({ level }) => level))];
  const group = (level: Exam['level']): string => `
    <h4 class="exam-level">${esc(level)}</h4>
    <ul class="exam-list">${exams.filter((exam) => exam.level === level).map(examRow).join('')}</ul>`;
  return section(
    'Studying for an exam?',
    `<p class="prose">Pick one to read what it covers. The map then keeps only the services its official guide names.</p>
     ${levels.map(group).join('')}`
  );
};

const domainRow = ({ title, weight }: Exam['domains'][number]): string => `
  <li class="domain">
    <span class="domain-title">${esc(title)}</span>
    <span class="domain-weight">${weight}%</span>
    <span class="domain-bar" style="--share: ${weight / 100}"></span>
  </li>`;

const fact = (term: string, value: string): string => `<div><dt>${esc(term)}</dt><dd>${value}</dd></div>`;

const examIntro = (exam: Exam, { concepts }: AppContext): string => {
  const { name, code, level, about, experience, questions, scoredQuestions, minutes, passingScore, url, status, domains, services } = exam;
  const hasConcepts = concepts.some(({ tasks }) => tasks[exam.id]);
  const practice = `<button type="button" class="btn ${hasConcepts ? '' : 'btn--primary'}" data-action="practice">Practice</button>`;
  return `
    <p class="exam-code">${esc(code)}, ${esc(level.toLowerCase())}</p>
    <h2 class="panel-title">${esc(name)}</h2>
    ${statusCallout(status)}
    <p class="lead">${esc(about)}</p>
    <div class="button-row button-row--even">
      ${hasConcepts ? '<button type="button" class="btn btn--primary" data-action="concepts">Learn the concepts</button>' : ''}
      ${practice}
    </div>
    <dl class="facts">
      ${fact('Made for', esc(experience))}
      ${fact('Exam', `${questions} questions in ${minutes} minutes`)}
      ${fact('To pass', `${passingScore} of 1,000 points`)}
      ${fact('Source', `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Official exam guide</a>`)}
    </dl>
    ${section('What it tests', `<ul class="domains">${domains.map(domainRow).join('')}</ul>
      <p class="prose domains-note">${questions - scoredQuestions} of the ${questions} questions do not count. AWS tries them out, and does not say which ones they are.</p>`)}
    ${section('On the map', `<p class="prose">You now see the ${services.length} services from this site that the exam guide names. AWS says its own list is not complete.</p>`)}`;
};

const welcome = (ctx: AppContext): string => `
  <h2 class="panel-title">See how AWS fits together</h2>
  <p class="lead">${Object.keys(ctx.services).length} services and ${ctx.connections.length} relationships on one map. Colors match the official AWS diagrams.</p>
  ${examPicker(ctx)}`;

const HOW_TO = `
  <ul class="howto">
    <li><strong>Hover a tile</strong> to see what it connects to.</li>
    <li><strong>Select it</strong> to read when to pick it and what the exam asks.</li>
    <li><strong>Regroup the map</strong> to see the same services by where they live, what you manage or exam level.</li>
  </ul>`;

export const exploreView = (state: AppState, ctx: AppContext): string => {
  const grouping = GROUPINGS[state.grouping];
  const exam = ctx.exams.find(({ id }) => id === state.exam);

  return `
    <div class="panel-body">
      ${topbar('Guide', 'Close guide')}
      ${exam ? examIntro(exam, ctx) : welcome(ctx)}
      ${closuresSection(exam, ctx)}
      ${section(`Grouped by ${grouping.label.toLowerCase()}`, `<p class="prose">${esc(grouping.description)}</p>`)}
      ${section('How to use the map', HOW_TO)}
      ${section('What the lines mean', `<ul class="legend-list">${RELATION_TYPE_IDS.map(legendItem).join('')}</ul>`)}
      <p class="panel-footnote">Press <kbd>/</kbd> to search and <kbd>Esc</kbd> to go back.</p>
    </div>`;
};
