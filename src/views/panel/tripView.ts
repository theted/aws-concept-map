import { EXAMPLE_TRIPS } from '../../config/ways';
import { describeConnection, edgeId } from '../../data/graph';
import { stopsOf, type Leg, type Way } from '../../data/ways';
import type { AppContext } from '../../state/context';
import { tripWays, wayIndex } from '../../state/trip';
import { tripEnds } from '../../state/url';
import type { AppState, Trip } from '../../types';
import { esc } from '../../utils/dom';
import { icon } from '../icon';
import { section, serviceName, topbar } from './fragments';

const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

const listNames = (ids: readonly string[], ctx: AppContext): string => {
  const names = ids.map((id) => serviceName(id, ctx));
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
};

const tripButton = (ends: Pick<Trip, 'from' | 'to'>, label: string, className: string, name = label): string =>
  `<button type="button" class="${className}" data-trip="${esc(tripEnds(ends))}" aria-label="${esc(name)}">${esc(label)}</button>`;

/** Its number is the one on the tile. The first and last stop can be picked again. */
const stopItem = (id: string, index: number, change: string, ctx: AppContext): string => `
  <li class="trip-stop" style="--cat: var(--cat-${ctx.services[id].category})">
    <span class="trip-num">${index + 1}</span>
    <button type="button" class="trip-service" data-service="${esc(id)}">
      ${icon(id)}
      <span><span class="trip-name">${serviceName(id, ctx)}</span> <span class="trip-tag">${esc(ctx.services[id].tagline)}</span></span>
    </button>
    ${change}
  </li>`;

/** Going with the arrow, stop, text and next stop read as one sentence. Going against it needs the whole sentence. */
const legItem = ({ connection, forward }: Leg, ctx: AppContext): string => `
  <li class="trip-leg${forward ? '' : ' trip-leg--back'}" data-relation="${connection.type}" data-edge="${esc(edgeId(connection))}">
    ${esc(forward ? connection.verb : describeConnection(connection, ctx.services))}
  </li>`;

const wayList = (way: Way, trip: Trip, ctx: AppContext): string => {
  const stops = stopsOf(way);
  const change = (index: number): string => {
    if (index === 0) return tripButton({ ...trip, from: null }, 'Change', 'text-btn', 'Change the start');
    return index === stops.length - 1 ? tripButton({ ...trip, to: null }, 'Change', 'text-btn', 'Change the end') : '';
  };
  return `<ol class="trip">${stops
    .map((id, i) => `${stopItem(id, i, change(i), ctx)}${way[i] ? legItem(way[i], ctx) : ''}`)
    .join('')}</ol>`;
};

const otherWay = (way: Way, index: number, ctx: AppContext): string => {
  const between = stopsOf(way).slice(1, -1);
  return `
    <li>
      <button type="button" class="card trip-other" data-way="${index}">
        <span class="card-title">${between.length ? `Through ${listNames(between, ctx)}` : 'Straight there'}</span>
        <span class="trip-strip" aria-hidden="true">${way.map(({ connection }) => `<span data-relation="${connection.type}"></span>`).join('')}</span>
      </button>
    </li>`;
};

const foundView = (trip: Trip, ways: readonly Way[], state: AppState, ctx: AppContext): string => {
  const current = wayIndex(state, ways);
  const others = ways.map((way, i) => (i === current ? '' : otherWay(way, i, ctx))).join('');
  return `
    ${wayList(ways[current], trip, ctx)}
    <div class="button-row button-row--even">
      ${tripButton({ from: trip.to, to: trip.from }, 'Swap direction', 'btn')}
      <button type="button" class="btn" data-action="whole-map">${state.wholeMap ? 'Show only the route' : 'Show the whole map'}</button>
    </div>
    ${others ? section('Other ways', `<ul class="card-list">${others}</ul>`) : ''}`;
};

const blockedView = (trip: Trip): string => `
  <p class="lead">No lines lead from one to the other, because some kinds of lines are turned off.</p>
  <div class="button-row">
    <button type="button" class="btn btn--primary" data-action="all-types">Turn on all lines</button>
    ${tripButton({ ...trip, to: null }, 'Pick another end', 'btn')}
  </div>`;

/** An end that is still to be picked, drawn as an open place on the route. */
const openStop = (label: string, isNext: boolean): string => `
  <li class="trip-stop trip-stop--open${isNext ? ' is-next' : ''}">
    <span class="trip-num"></span>
    <span class="trip-hint">${isNext ? `<strong>${label}</strong> Select a tile, or search` : label}</span>
  </li>`;

const examples = (ctx: AppContext): string =>
  EXAMPLE_TRIPS.filter((ends) => ends.every((id) => ctx.services[id]))
    .map(([from, to]) => `<li>${tripButton({ from, to }, `${ctx.services[from].name} to ${ctx.services[to].name}`, 'chip')}</li>`)
    .join('');

const pickingView = (trip: Trip, ctx: AppContext): string => {
  const chips = trip.from || trip.to ? '' : examples(ctx);
  const end = (id: string | null, index: number, label: string, isNext: boolean): string =>
    id ? stopItem(id, index, tripButton({ from: null, to: null }, 'Change', 'text-btn', `Change ${label.toLowerCase()}`), ctx) : openStop(label, isNext);
  return `
    ${trip.from || trip.to ? '' : '<p class="lead">Pick two services, and the map draws how one reaches the other.</p>'}
    <ol class="trip">
      ${end(trip.from, 0, 'Start', true)}
      <li class="trip-leg trip-leg--open" aria-hidden="true"></li>
      ${end(trip.to, 1, 'End', !!trip.from)}
    </ol>
    ${chips ? section('Or try one of these', `<ul class="chip-list">${chips}</ul>`) : ''}`;
};

export const tripView = (trip: Trip, state: AppState, ctx: AppContext): string => {
  const { from, to } = trip;
  const isPicked = from !== null && to !== null;
  const ways = tripWays(state, ctx);
  const title = isPicked ? `${serviceName(from, ctx)} to ${serviceName(to, ctx)}` : 'Find a route';
  const context = ways.length ? count(ways[wayIndex(state, ways)].length, 'step') : 'Route';
  const body = !isPicked ? pickingView(trip, ctx) : ways.length ? foundView(trip, ways, state, ctx) : blockedView(trip);
  return `
    <div class="panel-body">
      ${topbar(context, 'Leave the route')}
      <h2 class="panel-title">${title}</h2>
      ${body}
    </div>`;
};
