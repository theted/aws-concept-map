import { HASH_KEYS } from '../config/constants';
import type { ExamId, GroupingId, Mode, TourPosition, Trip } from '../types';

/** The part of app state that lives in the URL, so views are shareable and Back works. */
export interface Route {
  service: string | null;
  tour: TourPosition | null;
  comparison: string | null;
  concept: string | null;
  trip: Trip | null;
  mode: Mode;
  grouping: GroupingId;
  exam: ExamId | null;
}

export const EMPTY_ROUTE: Route = {
  service: null,
  tour: null,
  comparison: null,
  concept: null,
  trip: null,
  mode: 'explore',
  grouping: 'architecture',
  exam: null,
};

/** Counts from 1 in the URL and from 0 in the state. */
const parsePosition = (value: string | null): number => {
  const position = Number.parseInt(value ?? '1', 10);
  return Number.isFinite(position) ? Math.max(position - 1, 0) : 0;
};

const parseTour = (params: URLSearchParams): TourPosition | null => {
  const id = params.get(HASH_KEYS.tour);
  if (!id) return null;
  return { id, step: parsePosition(params.get(HASH_KEYS.step)) };
};

/** `lambda.dynamodb`, or `lambda.` while the other end is still to be picked. */
export const tripEnds = ({ from, to }: Pick<Trip, 'from' | 'to'>): string => `${from ?? ''}.${to ?? ''}`;

export const parseTripEnds = (value: string): Pick<Trip, 'from' | 'to'> => {
  const [from, to] = value.split('.');
  return { from: from || null, to: to || null };
};

const parseTrip = (params: URLSearchParams): Trip | null => {
  const ends = params.get(HASH_KEYS.trip);
  return ends ? { ...parseTripEnds(ends), way: parsePosition(params.get(HASH_KEYS.way)) } : null;
};

/**
 * Parses `#service=lambda`, `#tour=data-lake&step=2` (1-based), `#compare=caching`, `#concept=rag`,
 * `#route=route53.dynamodb&way=2` or `#view=stories`,
 * each optionally followed by `&group=…&exam=…`. Values are not validated here; the router does that.
 */
export const parseHash = (hash: string): Route => {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const tour = parseTour(params);
  const comparison = tour ? null : params.get(HASH_KEYS.comparison) || null;
  const concept = tour || comparison ? null : params.get(HASH_KEYS.concept) || null;
  const trip = tour || comparison || concept ? null : parseTrip(params);
  const layerMode = tour ? 'stories' : comparison ? 'compare' : concept ? 'concepts' : trip ? 'explore' : null;
  return {
    service: layerMode ? null : params.get(HASH_KEYS.service) || null,
    tour,
    comparison,
    concept,
    trip,
    mode: layerMode ?? ((params.get(HASH_KEYS.mode) || EMPTY_ROUTE.mode) as Mode),
    grouping: (params.get(HASH_KEYS.grouping) || EMPTY_ROUTE.grouping) as GroupingId,
    exam: (params.get(HASH_KEYS.exam) || null) as ExamId | null,
  };
};

/** What the panel shows. A service covers the layers below it, so only the service is recorded. */
const contentParams = ({ service, tour, comparison, concept, trip, mode }: Route): [string, string][] => {
  if (service) return [[HASH_KEYS.service, service]];
  if (tour) return [[HASH_KEYS.tour, tour.id], [HASH_KEYS.step, String(tour.step + 1)]];
  if (comparison) return [[HASH_KEYS.comparison, comparison]];
  if (concept) return [[HASH_KEYS.concept, concept]];
  if (trip) return [[HASH_KEYS.trip, tripEnds(trip)], ...(trip.way ? [[HASH_KEYS.way, String(trip.way + 1)] as [string, string]] : [])];
  return mode === EMPTY_ROUTE.mode ? [] : [[HASH_KEYS.mode, mode]];
};

const mapParams = ({ grouping, exam }: Route): [string, string][] => [
  ...(grouping === EMPTY_ROUTE.grouping ? [] : [[HASH_KEYS.grouping, grouping] as [string, string]]),
  ...(exam ? [[HASH_KEYS.exam, exam] as [string, string]] : []),
];

export const toHash = (route: Route): string => {
  const pairs = [...contentParams(route), ...mapParams(route)];
  return pairs.length ? `#${pairs.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&')}` : '';
};

export const sameRoute = (a: Route, b: Route): boolean => toHash(a) === toHash(b);

/**
 * Stepping within a tour, changing a trip, or rearranging the map, replaces the history entry:
 * Back should leave the tour, trip or service rather than rewind every click.
 */
export const isMinorChange = (prev: Route, next: Route): boolean => {
  const sameTour = !prev.service && !next.service && !!prev.tour && prev.tour.id === next.tour?.id;
  const sameTrip = !prev.service && !next.service && !!prev.trip && !!next.trip;
  const sameContent = JSON.stringify(contentParams(prev)) === JSON.stringify(contentParams(next));
  return sameTour || sameTrip || sameContent;
};
