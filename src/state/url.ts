import { HASH_KEYS } from '../config/constants';
import type { ExamId, GroupingId, Mode, TourPosition } from '../types';

/** The part of app state that lives in the URL, so views are shareable and Back works. */
export interface Route {
  service: string | null;
  tour: TourPosition | null;
  comparison: string | null;
  concept: string | null;
  mode: Mode;
  grouping: GroupingId;
  exam: ExamId | null;
}

export const EMPTY_ROUTE: Route = {
  service: null,
  tour: null,
  comparison: null,
  concept: null,
  mode: 'explore',
  grouping: 'architecture',
  exam: null,
};

const parseTour = (params: URLSearchParams): TourPosition | null => {
  const id = params.get(HASH_KEYS.tour);
  if (!id) return null;
  const step = Number.parseInt(params.get(HASH_KEYS.step) ?? '1', 10);
  return { id, step: Number.isFinite(step) ? Math.max(step - 1, 0) : 0 };
};

/**
 * Parses `#service=lambda`, `#tour=data-lake&step=2` (1-based), `#compare=caching`, `#concept=rag` or `#view=stories`,
 * each optionally followed by `&group=…&exam=…`. Values are not validated here; the router does that.
 */
export const parseHash = (hash: string): Route => {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const tour = parseTour(params);
  const comparison = tour ? null : params.get(HASH_KEYS.comparison) || null;
  const concept = tour || comparison ? null : params.get(HASH_KEYS.concept) || null;
  const layerMode = tour ? 'stories' : comparison ? 'compare' : concept ? 'concepts' : null;
  return {
    service: layerMode ? null : params.get(HASH_KEYS.service) || null,
    tour,
    comparison,
    concept,
    mode: layerMode ?? ((params.get(HASH_KEYS.mode) || EMPTY_ROUTE.mode) as Mode),
    grouping: (params.get(HASH_KEYS.grouping) || EMPTY_ROUTE.grouping) as GroupingId,
    exam: (params.get(HASH_KEYS.exam) || null) as ExamId | null,
  };
};

/** What the panel shows. A service covers the layers below it, so only the service is recorded. */
const contentParams = ({ service, tour, comparison, concept, mode }: Route): [string, string][] => {
  if (service) return [[HASH_KEYS.service, service]];
  if (tour) return [[HASH_KEYS.tour, tour.id], [HASH_KEYS.step, String(tour.step + 1)]];
  if (comparison) return [[HASH_KEYS.comparison, comparison]];
  if (concept) return [[HASH_KEYS.concept, concept]];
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
 * Stepping within a tour, or rearranging the map, replaces the history entry:
 * Back should leave the tour or service rather than rewind every click.
 */
export const isMinorChange = (prev: Route, next: Route): boolean => {
  const sameTour = !prev.service && !next.service && !!prev.tour && prev.tour.id === next.tour?.id;
  const sameContent = JSON.stringify(contentParams(prev)) === JSON.stringify(contentParams(next));
  return sameTour || sameContent;
};
