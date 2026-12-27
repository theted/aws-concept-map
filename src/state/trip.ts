import type { Graph } from '../data/graph';
import { findWays, stopsOf, type Way } from '../data/ways';
import type { AppState, Trip } from '../types';
import type { AppContext } from './context';

type TripState = Pick<AppState, 'trip' | 'exam' | 'hiddenTypes'>;

const MAX_REMEMBERED = 300;
/** Every render asks for the same ways, and moving the pointer asks for a new one per tile. */
const remembered = new WeakMap<Graph, Map<string, Way[]>>();

const waysBetween = (from: string, to: string, { exam, hiddenTypes }: TripState, ctx: AppContext): Way[] => {
  const cache = remembered.get(ctx.graph) ?? new Map<string, Way[]>();
  remembered.set(ctx.graph, cache);
  const key = [from, to, exam, ...hiddenTypes].join();
  const known = cache.get(key);
  if (known) return known;

  const inScope = ctx.exams.find(({ id }) => id === exam)?.services;
  const ways = findWays(from, to, ctx, { hiddenTypes, inScope: inScope && new Set(inScope) });
  if (cache.size >= MAX_REMEMBERED) cache.clear();
  cache.set(key, ways);
  return ways;
};

const isPicked = (trip: Trip | null): trip is Trip & { from: string; to: string } => !!trip?.from && !!trip.to;

/** All ways for a trip with both ends picked, best first. */
export const tripWays = (state: TripState, ctx: AppContext): readonly Way[] =>
  isPicked(state.trip) ? waysBetween(state.trip.from, state.trip.to, state, ctx) : [];

/** Which of the ways is shown. The number may come from an old link, or from before some lines were turned off. */
export const wayIndex = ({ trip }: TripState, ways: readonly Way[]): number =>
  Math.max(Math.min(trip?.way ?? 0, ways.length - 1), 0);

/** The way to draw. While an end is missing, the tile under the pointer stands in for it. */
export const shownWay = (state: TripState & Pick<AppState, 'hovered'>, ctx: AppContext): Way | null => {
  const { trip, hovered } = state;
  if (isPicked(trip)) {
    const ways = tripWays(state, ctx);
    return ways[wayIndex(state, ways)] ?? null;
  }
  const from = trip?.from ?? hovered;
  const to = trip?.to ?? hovered;
  return from && to ? (waysBetween(from, to, state, ctx)[0] ?? null) : null;
};

/** What a trip has settled on so far. A way that is only a preview does not count: it changes with every move. */
export const tripStops = (state: AppState, ctx: AppContext): string[] => {
  const { trip } = state;
  const way = isPicked(trip) ? shownWay(state, ctx) : null;
  return way ? stopsOf(way) : [trip?.from, trip?.to].filter((id) => !!id) as string[];
};

/** Whether the map shows the stops alone. An open service needs its neighbors back. */
export const isFolded = (state: AppState, ctx: AppContext): boolean =>
  !state.wholeMap && !state.selected && isPicked(state.trip) && tripWays(state, ctx).length > 0;
