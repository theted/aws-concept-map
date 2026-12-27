import { CATEGORIES } from '../../config/categories';
import { MAX_CONCEPT_LINKS } from '../../config/constants';
import { MANAGEMENT, SCOPES } from '../../config/facets';
import { RELATION_TYPES, RELATION_TYPE_IDS } from '../../config/relations';
import { edgeId, groupByType, type Relation } from '../../data/graph';
import { tripEnds } from '../../state/url';
import { conceptsFeaturing } from '../../data/concepts';
import { toursFeaturing } from '../../data/tours';
import type { AppContext } from '../../state/context';
import type { AppState, RelationType, Service, ServicePage } from '../../types';
import { esc } from '../../utils/dom';
import { icon } from '../icon';
import { bulletList, section, serviceName, swatch, topbar } from './fragments';
import { partsSection, serviceWarning } from './noticeView';

/** Full sentence with the other service emphasized; the row navigates to it. */
const relationRow = ({ connection, other, direction }: Relation, ctx: AppContext): string => {
  const otherName = `<strong class="rel-other">${serviceName(other, ctx)}</strong>`;
  const selfName = `<span class="rel-self">${serviceName(direction === 'out' ? connection.from : connection.to, ctx)}</span>`;
  const [subject, object] = direction === 'out' ? [selfName, otherName] : [otherName, selfName];
  return `
    <li>
      <button type="button" class="rel-row" data-service="${esc(other)}" data-edge="${esc(edgeId(connection))}">
        ${icon(other)}
        <span class="rel-text">${subject} ${esc(connection.verb)} ${object}</span>
      </button>
    </li>`;
};

const relationGroup = ([type, relations]: [RelationType, Relation[]], ctx: AppContext): string => `
  <div class="rel-group" data-type="${type}">
    <h4 class="rel-group-title">${swatch(type)}${esc(RELATION_TYPES[type].label)}</h4>
    <ul class="rel-list">${relations.map((relation) => relationRow(relation, ctx)).join('')}</ul>
  </div>`;

const relationsSection = (id: string, ctx: AppContext): string => {
  const relations = ctx.graph.relationsOf(id);
  if (relations.length === 0) return '';
  const groups = groupByType(relations, RELATION_TYPE_IDS).map((group) => relationGroup(group, ctx)).join('');
  const start = `<button type="button" class="btn trip-start" data-trip="${esc(tripEnds({ from: id, to: null }))}">Find a route from here</button>`;
  return section('How it connects', `${start}${groups}`, `<span class="count">${relations.length}</span>`);
};

const factsHtml = (id: string, { scope, management }: Service, { exams }: AppContext): string => {
  const inExams = exams.filter(({ services }) => services.includes(id));
  const examText = inExams.length
    ? inExams.map(({ name, code }) => `<abbr class="exam-tag" title="${esc(name)}">${esc(code)}</abbr>`).join('')
    : 'Not named in the exams covered here';
  return `
    <dl class="facts">
      <div><dt>Lives in</dt><dd title="${esc(SCOPES[scope].blurb)}">${esc(SCOPES[scope].label)}</dd></div>
      <div><dt>Your share</dt><dd title="${esc(MANAGEMENT[management].blurb)}">${esc(MANAGEMENT[management].label)}</dd></div>
      <div><dt>Exams</dt><dd class="exam-tags">${examText}</dd></div>
    </dl>`;
};

const chipList = (chips: string[]): string => `<ul class="chip-list">${chips.map((chip) => `<li>${chip}</li>`).join('')}</ul>`;

const comparisonsSection = (id: string, { comparisons }: AppContext): string => {
  const chips = comparisons
    .filter(({ services }) => services.some(({ service }) => service === id))
    .map((c) => `<button type="button" class="chip" data-comparison="${esc(c.id)}">${esc(c.title)}</button>`);
  return chips.length ? section('Compare it', chipList(chips)) : '';
};

const conceptsSection = (id: string, { concepts }: AppContext): string => {
  const chips = conceptsFeaturing(concepts, id)
    .slice(0, MAX_CONCEPT_LINKS)
    .map((c) => `<button type="button" class="chip" data-concept="${esc(c.id)}">${esc(c.title)}</button>`);
  return chips.length ? section('Ideas behind it', chipList(chips)) : '';
};

const toursSection = (id: string, ctx: AppContext): string => {
  const chips = toursFeaturing(ctx.tours, id).map(
    ({ tour, step }) =>
      `<button type="button" class="chip" data-tour="${esc(tour.id)}" data-step="${step}">${esc(tour.title)}</button>`
  );
  return chips.length ? section('See it in a story', chipList(chips)) : '';
};

const resourcesSection = ({ resources }: ServicePage): string =>
  resources.length === 0
    ? ''
    : section(
        'Learn more',
        `<ul class="links">${resources
          .map(({ title, url }) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a></li>`)
          .join('')}</ul>`
      );

/** Tells the user what closing this page returns to. */
const closeLabel = ({ tour, comparison, concept, trip, quiz, mode }: AppState): string => {
  if (tour) return 'Back to the story';
  if (comparison) return 'Back to the comparison';
  if (concept) return 'Back to the concept';
  if (trip) return 'Back to the route';
  return quiz && mode === 'practice' ? 'Back to practice' : 'Close';
};

/** What the map already knows about a service, so its page can open with this before the texts arrive. */
export const serviceHead = (id: string, state: AppState, { services }: AppContext): string => {
  const { name, fullName, category } = services[id];
  const back = closeLabel(state);
  const backLink =
    back === 'Close' ? '' : `<button type="button" class="text-btn back-link" data-action="close">${back}</button>`;
  return `
    ${topbar(backLink || esc(CATEGORIES[category].label), back)}
    <div class="service-head">
      ${icon(id, 'service-icon')}
      <div>
        <h2 class="panel-title">${esc(name)}</h2>
        ${fullName !== name ? `<p class="full-name">${esc(fullName)}</p>` : ''}
      </div>
    </div>`;
};

export const serviceView = (id: string, state: AppState, ctx: AppContext): string => {
  const service = ctx.services[id];
  const page = ctx.pages[id];
  return `
    <div class="panel-body" style="--cat: var(--cat-${service.category})">
      ${serviceHead(id, state, ctx)}
      ${serviceWarning(id, ctx)}
      <p class="lead">${esc(page.summary)}</p>
      <p class="callout callout--pick"><strong>Pick it when</strong> <span>${esc(page.pickWhen)}</span></p>
      ${factsHtml(id, service, ctx)}
      ${partsSection(id, ctx)}
      ${section('For example', `<p class="prose">${esc(page.example)}</p>`)}
      ${section('Know for the exam', bulletList(page.keyPoints))}
      ${relationsSection(id, ctx)}
      ${comparisonsSection(id, ctx)}
      ${toursSection(id, ctx)}
      ${conceptsSection(id, ctx)}
      ${page.extendedDescription ? section('In depth', `<p class="prose">${esc(page.extendedDescription)}</p>`) : ''}
      ${resourcesSection(page)}
    </div>`;
};
