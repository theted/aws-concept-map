import { MODES } from '../config/facets';
import { GROUPINGS } from '../config/groupings';
import { findComparison } from '../data/comparisons';
import { clampStep, findTour } from '../data/tours';
import type { AppState } from '../types';
import type { AppContext } from './context';
import type { Store } from './store';
import { EMPTY_ROUTE, isMinorChange, parseHash, sameRoute, toHash, type Route } from './url';

const routeOf = ({ selected, tour, comparison, concept, mode, grouping, exam }: AppState): Route => ({
  service: selected,
  tour,
  comparison,
  concept,
  mode,
  grouping,
  exam,
});

/** Drops unknown ids so a stale or hand-edited link falls back to the overview. */
export const sanitizeRoute = (route: Route, ctx: AppContext): Route => {
  const tour = findTour(ctx.tours, route.tour?.id);
  const comparison = findComparison(ctx, route.comparison);
  const concept = ctx.concepts.find(({ id }) => id === route.concept);
  // A dropped tour, comparison or concept should not leave its mode behind.
  const lostContent = (route.tour && !tour) || (route.comparison && !comparison) || (route.concept && !concept);
  return {
    service: route.service && Object.hasOwn(ctx.services, route.service) ? route.service : null,
    tour: tour && route.tour ? { id: tour.id, step: clampStep(tour, route.tour.step) } : null,
    comparison: comparison?.id ?? null,
    concept: concept?.id ?? null,
    mode: !lostContent && Object.hasOwn(MODES, route.mode) ? route.mode : EMPTY_ROUTE.mode,
    grouping: Object.hasOwn(GROUPINGS, route.grouping) ? route.grouping : EMPTY_ROUTE.grouping,
    exam: ctx.exams.find(({ id }) => id === route.exam)?.id ?? null,
  };
};

const routePatch = ({ service, ...rest }: Route): Partial<AppState> => ({
  ...rest,
  selected: service,
  focusedEdge: null,
  guideOpen: rest.mode !== EMPTY_ROUTE.mode,
});

const urlFor = (route: Route): string => `${window.location.pathname}${window.location.search}${toHash(route)}`;

/** `#map-root` and the like point at an element, not at a view: every route has a `key=value`. */
const isPageAnchor = (hash: string): boolean => hash.length > 1 && !hash.includes('=');

/** Two-way sync between the store and `location.hash`, with Back/Forward support. */
export const connectRouter = (store: Store<AppState>, ctx: AppContext): void => {
  let syncingFromUrl = false;

  const applyUrl = (): void => {
    // Following "Skip to map" must not reset the view; put its address back instead.
    if (isPageAnchor(window.location.hash)) {
      history.replaceState(null, '', urlFor(routeOf(store.get())));
      return;
    }
    syncingFromUrl = true;
    const route = sanitizeRoute(parseHash(window.location.hash), ctx);
    // As in `setExam`: a quiz does not survive a change of exam.
    store.set(({ exam }) => ({ ...routePatch(route), ...(exam !== route.exam && { quiz: null }) }));
    syncingFromUrl = false;
    history.replaceState(null, '', urlFor(route));
  };

  store.subscribe((state, prev) => {
    const next = routeOf(state);
    const before = routeOf(prev);
    if (syncingFromUrl || sameRoute(next, before)) return;
    if (isMinorChange(before, next)) history.replaceState(null, '', urlFor(next));
    else history.pushState(null, '', urlFor(next));
  });

  window.addEventListener('popstate', applyUrl);
  applyUrl();
};
