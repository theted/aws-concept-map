import { GROUPINGS } from '../config/groupings';
import { searchServices } from '../data/search';
import { findTour } from '../data/tours';
import type { AppState, GroupingId } from '../types';
import type { AppContext } from './context';
import { openGroup, sceneFor, type EdgeSpec, type TileStatus } from './scenes';
import { isFolded, tripStops } from './trip';

export interface MapViewModel {
  grouping: GroupingId;
  /** Service id → zone id in the current grouping */
  zones: Map<string, string>;
  tiles: Map<string, TileStatus>;
  edges: EdgeSpec[];
  /** Only the stops of a trip are left, so there is room to spread them out */
  folded: boolean;
}

const BASE_STATUS: TileStatus = {
  selected: false,
  preview: false,
  relation: null,
  dimmed: false,
  filtered: false,
  hidden: false,
  verdict: null,
  step: null,
};

/** Services the user is working with stay on the map even when the exam filter excludes them. */
const pinnedServices = (state: AppState, ctx: AppContext): string[] => [
  ...(state.selected ? [state.selected] : []),
  ...(findTour(ctx.tours, state.tour?.id)?.steps.map(({ service }) => service) ?? []),
  ...openGroup(state, ctx),
  ...tripStops(state, ctx),
];

export const deriveMapView = (state: AppState, ctx: AppContext): MapViewModel => {
  const exam = ctx.exams.find(({ id }) => id === state.exam);
  const inScope = exam && new Set([...exam.services, ...pinnedServices(state, ctx)]);
  const folded = isFolded(state, ctx);
  const stops = new Set(tripStops(state, ctx));
  const isHidden = (id: string): boolean => (folded ? !stops.has(id) : !!inScope && !inScope.has(id));

  const matches = new Set(searchServices(ctx.services, ctx.pages, state.query));
  const isFiltered = (id: string): boolean => state.query.trim() !== '' && !matches.has(id);

  const { zoneOf } = GROUPINGS[state.grouping];
  const { decorate, edges } = sceneFor(state, ctx);
  const entries = Object.entries(ctx.services);

  return {
    grouping: state.grouping,
    zones: new Map(entries.map(([id, service]) => [id, zoneOf(id, service, ctx.exams)])),
    tiles: new Map(
      entries.map(([id]) => [
        id,
        { ...BASE_STATUS, ...decorate(id), filtered: isFiltered(id), hidden: isHidden(id) },
      ])
    ),
    edges: edges.filter(({ from, to }) => !isHidden(from) && !isHidden(to)),
    folded,
  };
};
