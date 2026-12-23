import { RELATION_TYPES } from '../../config/relations';
import type { AppContext } from '../../state/context';
import type { RelationType, Status } from '../../types';
import { esc } from '../../utils/dom';
import { icon, iconStrip } from '../icon';

/** Small HTML building blocks shared by the panel views. */

export const closeButton = (label = 'Close'): string =>
  `<button type="button" class="icon-btn panel-close" data-action="close" aria-label="${esc(label)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
  </button>`;

export const topbar = (context: string, closeLabel?: string): string =>
  `<div class="panel-topbar"><p class="panel-context">${context}</p>${closeButton(closeLabel)}</div>`;

export const section = (title: string, body: string, extra = ''): string =>
  `<section class="panel-section"><h3 class="section-title">${esc(title)}${extra}</h3>${body}</section>`;

export const swatch = (type: RelationType): string => `<span class="swatch swatch--${type}" aria-hidden="true"></span>`;

export const legendItem = (type: RelationType): string => {
  const { label, description } = RELATION_TYPES[type];
  return `<li class="legend-item">${swatch(type)}<span><strong>${esc(label)}.</strong> ${esc(description)}</span></li>`;
};

export const bulletList = (items: readonly string[], className = 'points'): string =>
  `<ul class="${className}">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;

/** Tells the reader that AWS is closing or replacing something. */
export const statusCallout = (status?: Status): string =>
  status
    ? `<p class="callout callout--warning"><strong>${esc(status.label)}.</strong> ${esc(status.note)}
        <a href="${esc(status.url)}" target="_blank" rel="noopener noreferrer">AWS notice</a></p>`
    : '';

export const serviceName = (id: string, ctx: AppContext): string => esc(ctx.services[id]?.name ?? id);

/** Icon and name of a service; opens it. */
export const serviceLink = (id: string, ctx: AppContext): string =>
  `<button type="button" class="service-link" data-service="${esc(id)}">${icon(id)}<span>${serviceName(id, ctx)}</span></button>`;

/** List entry for a tour or comparison, previewing the services involved. */
export const card = (dataAttr: string, title: string, text: string, services: readonly string[]): string => `
  <li>
    <button type="button" class="card" ${dataAttr}>
      <span class="card-title">${esc(title)}</span>
      <span class="card-text">${esc(text)}</span>
      ${iconStrip(services)}
    </button>
  </li>`;
