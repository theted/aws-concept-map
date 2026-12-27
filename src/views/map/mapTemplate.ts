import { COLUMN_CAPTIONS, COLUMN_ORDER, STACKED_ORDER, type MapColumn } from '../../config/categories';
import type { Grouping, ZoneMeta } from '../../config/groupings';
import { RELATION_TYPE_IDS } from '../../config/relations';
import type { CategoryId, ServiceMap } from '../../types';
import { esc } from '../../utils/dom';
import { MARK_WORDS, markOf, noticeLabel, wholeNotice } from '../../data/notices';
import { icon } from '../icon';

const ARROW_KINDS = [...RELATION_TYPE_IDS, 'tour'];

const marker = (id: string, kind: string, size: number): string => `
  <marker id="${id}" class="arrow arrow--${kind}" viewBox="0 0 10 10" refX="9" refY="5"
    markerWidth="${size}" markerHeight="${size}" markerUnits="userSpaceOnUse" orient="auto">
    <path d="M 0 1 L 9 5 L 0 9 z" />
  </marker>`;

/** The legs of a trip are thicker lines, so they get a larger head. */
const markerDefs = (): string =>
  ARROW_KINDS.map((kind) => marker(`arrow-${kind}`, kind, 7) + marker(`arrow-leg-${kind}`, kind, 12)).join('');

/** Tiles are created once and moved between zones, so a regrouping can animate them. */
export const tileHtml = (id: string, services: ServiceMap): string => {
  const service = services[id];
  const { name, fullName, tagline, category } = service;
  const mark = markOf(service);
  const whole = wholeNotice(service);
  const warning = whole ? `. ${noticeLabel(whole)}` : mark ? '. Some parts are closed or ending' : '';
  return `
    <li class="tile-slot" style="--cat: var(--cat-${category})">
      <button type="button" class="tile" data-id="${esc(id)}" aria-pressed="false" ${mark ? `data-mark="${mark}"` : ''}
        aria-label="${esc(`${name}: ${tagline}${warning}`)}" title="${esc(`${fullName}${warning}`)}">
        ${icon(id, 'tile-icon')}
        <span class="tile-text">
          <span class="tile-name">${esc(name)}</span>
          <span class="tile-tag">${esc(tagline)}</span>
        </span>
        <span class="tile-step" aria-hidden="true"></span>
        ${mark ? `<span class="tile-mark" aria-hidden="true">${MARK_WORDS[mark]}</span>` : ''}
      </button>
    </li>`;
};

const zoneHtml = (zone: ZoneMeta, zones: readonly ZoneMeta[]): string => {
  const children = zones.filter(({ parent }) => parent === zone.id);
  const stacked = STACKED_ORDER.indexOf(zone.id as CategoryId);
  return `
    <section class="zone${zone.dashed ? ' zone--dashed' : ''}" data-zone="${esc(zone.id)}" aria-labelledby="zone-${esc(zone.id)}"
      style="--zone: ${zone.color};${stacked >= 0 ? ` order: ${stacked}` : ''}">
      <header class="zone-header">
        ${zone.icon ? icon(zone.icon, 'zone-icon') : '<span class="zone-icon zone-icon--plain"></span>'}
        <h2 class="zone-title" id="zone-${esc(zone.id)}">${esc(zone.label)}</h2>
        <p class="zone-blurb">${esc(zone.blurb)}</p>
      </header>
      <ul class="zone-tiles" data-tiles="${esc(zone.id)}"></ul>
      ${children.map((child) => zoneHtml(child, zones)).join('')}
    </section>`;
};

const columnHtml = (column: MapColumn, zones: readonly ZoneMeta[]): string => `
  <div class="map-column" data-column="${column}">
    <p class="column-caption${column === 'center' ? ' column-caption--entry' : ''}">${esc(COLUMN_CAPTIONS[column])}</p>
    ${zones.filter((zone) => zone.column === column).map((zone) => zoneHtml(zone, zones)).join('')}
  </div>`;

export const framesHtml = ({ layout, zones }: Grouping): string =>
  layout === 'columns'
    ? COLUMN_ORDER.map((column) => columnHtml(column, zones)).join('')
    : zones.filter(({ parent }) => !parent).map((zone) => zoneHtml(zone, zones)).join('');

export const mapHtml = (): string => `
  <div class="map">
    <svg class="edges" aria-hidden="true" focusable="false">
      <defs>${markerDefs()}</defs>
      <g class="edges-layer"></g>
    </svg>
    <div class="edge-labels" aria-hidden="true"></div>
    <div class="frames"></div>
  </div>`;
