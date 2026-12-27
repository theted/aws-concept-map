import { CONCEPT_THEMES } from '../../config/facets';
import { conceptsFor, examTask, nextConcept } from '../../data/concepts';
import type { AppContext } from '../../state/context';
import type { AppState, Concept, ConceptCard, ConceptTheme, Exam, Snippet } from '../../types';
import { esc } from '../../utils/dom';
import { figureHtml } from './figures';
import { card, section, serviceLink, topbar } from './fragments';

const conceptCards = (concepts: readonly ConceptCard[]): string =>
  `<ul class="card-list">${concepts
    .map(({ id, title, summary, services }) =>
      card(`data-concept="${esc(id)}"`, title, summary, services.map(({ service }) => service))
    )
    .join('')}</ul>`;

const listPage = (title: string, lead: string, body: string): string => `
  <div class="panel-body">
    ${topbar('Concepts', 'Close concepts')}
    <h2 class="panel-title">${esc(title)}</h2>
    <p class="lead">${esc(lead)}</p>
    ${body}
  </div>`;

const examList = (exam: Exam, ctx: AppContext): string => {
  const concepts = conceptsFor(ctx.concepts, exam.id);
  const sections = exam.domains.map(({ title, weight }, domain) => {
    const list = concepts.filter((concept) => examTask(concept, exam.id)?.domain === domain);
    return list.length ? section(title, conceptCards(list), `<span class="count">${weight}%</span>`) : '';
  });
  return listPage(
    `Concepts for ${exam.name}`,
    `${concepts.length} ideas that this exam builds on, in the order of its guide. The percentage is the weight of each part.`,
    sections.join('')
  );
};

/** Closed by default: together the themes hold too many concepts to scan at once. */
const themeItem = (theme: ConceptTheme, concepts: readonly ConceptCard[]): string => {
  const { label, blurb } = CONCEPT_THEMES[theme];
  return `
    <details class="theme" id="theme-${theme}">
      <summary>
        <span class="theme-name">${esc(label)}</span><span class="count">${concepts.length}</span>
        <span class="theme-blurb">${esc(blurb)}</span>
      </summary>
      ${conceptCards(concepts)}
    </details>`;
};

const themeList = ({ concepts }: AppContext): string => {
  const themes = (Object.keys(CONCEPT_THEMES) as ConceptTheme[])
    .map((theme) => ({ theme, list: concepts.filter((concept) => concept.theme === theme) }))
    .filter(({ list }) => list.length > 0);
  return listPage(
    'Learn the ideas behind AWS',
    `${concepts.length} ideas that exams test apart from any one service, each with a diagram and questions to check yourself. Choose an exam above the map to see only what it asks.`,
    `<div class="themes">${themes.map(({ theme, list }) => themeItem(theme, list)).join('')}</div>`
  );
};

export const conceptListView = ({ exam: examId }: AppState, ctx: AppContext): string => {
  const exam = ctx.exams.find(({ id }) => id === examId);
  return exam ? examList(exam, ctx) : themeList(ctx);
};

/** Focusable, because long lines scroll sideways and keyboard users must reach them too. */
const snippetHtml = ({ caption, language, code }: Snippet): string => `
  <figure class="snippet">
    <figcaption>${esc(caption)} <span class="snippet-language">${esc(language)}</span></figcaption>
    <pre tabindex="0" role="region" aria-label="${esc(caption)}"><code>${esc(code)}</code></pre>
  </figure>`;

const checkItem = ({ question, answer }: Concept['checks'][number]): string => `
  <details class="check">
    <summary>${esc(question)}</summary>
    <p>${esc(answer)}</p>
  </details>`;

const exampleHtml = ({ example: { situation, solution }, snippet }: Concept): string => `
  <p class="prose">${esc(situation)}</p>
  <p class="solution">${esc(solution)}</p>
  ${snippet ? snippetHtml(snippet) : ''}`;

const guideTags = ({ tasks }: ConceptCard, { exams }: AppContext): string =>
  exams
    .filter(({ id }) => tasks[id])
    .map(({ id, name, code }) => `<span class="exam-tag" title="${esc(name)}">${esc(code)} <span class="task">${esc(tasks[id]?.join(', ') ?? '')}</span></span>`)
    .join('');

const nextButton = ({ id, title }: ConceptCard): string => `
  <button type="button" class="next-link" data-concept="${esc(id)}">
    <span class="next-label">Next concept</span>
    <span class="next-title">${esc(title)}</span>
  </button>`;

export const conceptView = (card: ConceptCard, { exam }: AppState, ctx: AppContext): string => {
  const concept: Concept = { ...card, ...ctx.conceptBodies[card.id] };
  const { theme, title, summary, figure, terms, services, checks, remember } = concept;
  const next = nextConcept(ctx.concepts, card, exam);
  const termRows = terms
    .map(({ term, meaning }) => `<div class="term"><dt>${esc(term)}</dt><dd>${esc(meaning)}</dd></div>`)
    .join('');
  const roles = services
    .map(({ service, role }) => `<li class="trait">${serviceLink(service, ctx)}<p>${esc(role)}</p></li>`)
    .join('');

  return `
    <div class="panel-body">
      ${topbar(esc(CONCEPT_THEMES[theme].label), 'Back to all concepts')}
      <h2 class="panel-title">${esc(title)}</h2>
      <p class="lead">${esc(summary)}</p>
      ${figureHtml(figure)}
      <p class="callout"><strong>Remember.</strong> ${esc(remember)}</p>
      ${section('Example', exampleHtml(concept))}
      ${section('Key terms', `<dl class="terms">${termRows}</dl>`)}
      ${section('Where it shows up on the map', `<ul class="traits">${roles}</ul>`)}
      ${section('Check yourself', checks.map(checkItem).join(''))}
      ${section('Tasks in the exam guides', `<p class="exam-tags">${guideTags(concept, ctx)}</p>`)}
      ${next ? nextButton(next) : ''}
    </div>`;
};
