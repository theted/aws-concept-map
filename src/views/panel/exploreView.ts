import { GROUPINGS } from '../../config/groupings';
import { RELATION_TYPE_IDS } from '../../config/relations';
import type { AppContext } from '../../state/context';
import type { AppState, Exam } from '../../types';
import { esc } from '../../utils/dom';
import { legendItem, section, topbar } from './fragments';

const examRow = ({ id, name, code, level }: Exam): string => `
  <li>
    <button type="button" class="exam-row" data-exam="${id}">
      <span class="exam-name">${esc(name)}</span>
      <span class="exam-meta">${esc(code)}, ${esc(level.toLowerCase())}</span>
    </button>
  </li>`;

const examPicker = ({ exams }: AppContext): string =>
  section(
    'Studying for an exam?',
    `<p class="prose">Pick one and the map keeps only the services its official guide names.</p>
     <ul class="exam-list">${exams.map(examRow).join('')}</ul>`
  );

const domainRow = ({ title, weight }: Exam['domains'][number]): string => `
  <li class="domain">
    <span class="domain-title">${esc(title)}</span>
    <span class="domain-weight">${weight}%</span>
    <span class="domain-bar" style="--share: ${weight / 100}"></span>
  </li>`;

const examDetails = ({ name, code, services, domains, passingScore, scoredQuestions, url }: Exam): string =>
  section(
    `${name} (${code})`,
    `<p class="prose">The map shows the ${services.length} services from this site that the exam guide names. AWS says its list is not exhaustive.</p>
     <p class="prose">You need ${passingScore} of 1,000 points. ${scoredQuestions} questions count toward the score, split like this:</p>
     <ul class="domains">${domains.map(domainRow).join('')}</ul>
     <div class="button-row">
       <button type="button" class="btn btn--primary" data-action="practice">Practice for this exam</button>
       <a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Official guide</a>
     </div>`
  );

const HOW_TO = `
  <ul class="howto">
    <li><strong>Hover a tile</strong> to see what it connects to.</li>
    <li><strong>Select it</strong> to read when to pick it and what the exam asks.</li>
    <li><strong>Regroup the map</strong> to see the same services by where they live, what you manage or exam level.</li>
  </ul>`;

export const exploreView = (state: AppState, ctx: AppContext): string => {
  const grouping = GROUPINGS[state.grouping];
  const exam = ctx.exams.find(({ id }) => id === state.exam);
  const count = Object.keys(ctx.services).length;

  return `
    <div class="panel-body">
      ${topbar('Guide', 'Close guide')}
      <h2 class="panel-title">See how AWS fits together</h2>
      <p class="lead">${count} services and ${ctx.connections.length} relationships on one map. Colors match the official AWS diagrams.</p>
      ${exam ? examDetails(exam) : examPicker(ctx)}
      ${section(`Grouped by ${grouping.label.toLowerCase()}`, `<p class="prose">${esc(grouping.description)}</p>`)}
      ${section('How to use the map', HOW_TO)}
      ${section('What the lines mean', `<ul class="legend-list">${RELATION_TYPE_IDS.map(legendItem).join('')}</ul>`)}
      <p class="panel-footnote">Press <kbd>/</kbd> to search and <kbd>Esc</kbd> to go back.</p>
    </div>`;
};
