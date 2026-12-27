import type { AppContext } from '../../state/context';
import type { AppState, Comparison } from '../../types';
import { esc } from '../../utils/dom';
import { card, section, serviceLink, topbar } from './fragments';
import { mixupsSection } from './mixupsView';

const comparisonCard = ({ id, title, question, services }: Comparison): string =>
  card(`data-comparison="${esc(id)}"`, title, question, services.map(({ service }) => service));

export const compareListView = ({ mixups }: AppState, ctx: AppContext): string => `
  <div class="panel-body">
    ${topbar('Compare', 'Close comparisons')}
    <h2 class="panel-title">Tell similar services apart</h2>
    <p class="lead">Exam answers often differ by one detail. Each comparison lists the clues that point to one service.</p>
    ${mixupsSection(mixups, ctx)}
    <ul class="card-list card-list--spaced">${ctx.comparisons.map(comparisonCard).join('')}</ul>
  </div>`;

export const comparisonView = ({ title, question, services, clues, takeaway }: Comparison, ctx: AppContext): string => {
  const traits = services
    .map(({ service, trait }) => `<li class="trait">${serviceLink(service, ctx)}<p>${esc(trait)}</p></li>`)
    .join('');
  const clueRows = clues
    .map(({ clue, service }) => `<li class="clue"><p>${esc(clue)}</p>${serviceLink(service, ctx)}</li>`)
    .join('');

  return `
    <div class="panel-body">
      ${topbar('Comparison', 'Back to all comparisons')}
      <h2 class="panel-title">${esc(title)}</h2>
      <p class="lead">${esc(question)}</p>
      ${section('What sets each apart', `<ul class="traits">${traits}</ul>`)}
      ${section('Clue and answer', `<ul class="clues">${clueRows}</ul>`)}
      <p class="callout"><strong>Remember.</strong> ${esc(takeaway)}</p>
    </div>`;
};
