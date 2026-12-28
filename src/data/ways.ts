import { MEETING_PLACES, WAY_COST, WAY_LIMITS } from '../config/ways';
import type { AppContext } from '../state/context';
import type { Connection, RelationType } from '../types';
import type { Relation } from './graph';

/** One line followed on the way, with or against its arrow. */
export interface Leg {
  from: string;
  to: string;
  connection: Connection;
  /** False when the way follows the line against its arrow */
  forward: boolean;
}

/** Legs in travel order. Never empty: two services that are linked are one leg apart. */
export type Way = readonly Leg[];

export interface WayOptions {
  /** Kinds of lines the user has turned off */
  hiddenTypes: readonly RelationType[];
  /** Services outside the exam someone studies for are a detour. All count when absent. */
  inScope?: ReadonlySet<string>;
}

export const stopsOf = (way: Way): string[] => (way.length ? [way[0].from, ...way.map(({ to }) => to)] : []);

/** What the last leg says about the next: whether it went with its arrow, and where it ended. */
type Arrival = Pick<Leg, 'to' | 'forward'>;

const legCost = ({ connection: { type }, forward }: Leg): number =>
  forward ? WAY_COST.along[type] : WAY_COST.against[type];

/** What a detour through a service costs. Rules, bills and logs touch everything, so they explain little. */
const stopCost = (id: string, { services, graph }: AppContext, inScope?: ReadonlySet<string>): number => {
  const { category, notices = [] } = services[id];
  return (
    (WAY_COST.through[category] ?? 0) +
    graph.relationsOf(id).length * WAY_COST.perLink +
    (notices.some(({ what }) => !what) ? WAY_COST.closed : 0) +
    (inScope && !inScope.has(id) ? WAY_COST.outOfScope : 0)
  );
};

/**
 * "Firehose fills S3, and Athena reads it" meets in a store, and is a real way for data to go.
 * Two services that are both used by a third have less to do with each other.
 */
const turnCost = (at: Arrival, next: Leg, { services }: AppContext): number => {
  if (at.forward === next.forward) return 0;
  if (!at.forward) return WAY_COST.splitting;
  return MEETING_PLACES.has(services[at.to].category) ? 0 : WAY_COST.meeting;
};

const legOf = (from: string, { connection, other, direction }: Relation): Leg => ({
  from,
  to: other,
  connection,
  forward: direction === 'out',
});

const legKey = ({ from, to }: Leg): string => [from, to].sort().join('|');

/** What `leg` adds to a way that has come `at` a stop; `null` at the start. */
const stepCost = (at: Arrival | null, leg: Leg, ctx: AppContext, inScope?: ReadonlySet<string>): number =>
  legCost(leg) + (at ? stopCost(at.to, ctx, inScope) + turnCost(at, leg, ctx) : 0);

interface Found {
  cost: number;
  way: Way;
}

/** What to leave out, and when to give up. */
interface Search {
  /** Legs and stops not to use */
  banned?: ReadonlySet<string>;
  maxCost?: number;
}

/** The cheapest way, if there is one within the limits. Dijkstra; the map is far too small for a heap. */
const cheapestWay = (
  from: string,
  to: string,
  ctx: AppContext,
  { hiddenTypes, inScope }: WayOptions,
  { banned = new Set(), maxCost = Infinity }: Search = {}
): Way | null => {
  // Keyed by stop and direction of arrival, since that decides what a turn there costs.
  const open = new Map<string, Found>([[from, { cost: 0, way: [] }]]);
  const done = new Set<string>();

  for (;;) {
    if (open.size === 0) return null;
    const [key, { cost, way }] = [...open].reduce((a, b) => (b[1].cost < a[1].cost ? b : a));
    if (cost > maxCost) return null;
    const last = way.at(-1) ?? null;
    if (last?.to === to) return way;
    open.delete(key);
    done.add(key);

    const visited = new Set([from, ...way.map((leg) => leg.to)]);
    ctx.graph
      .relationsOf(last?.to ?? from)
      .filter(({ connection, other }) => !hiddenTypes.includes(connection.type) && !visited.has(other) && !banned.has(other))
      .map((relation) => legOf(last?.to ?? from, relation))
      .filter((leg) => !banned.has(legKey(leg)))
      .forEach((leg) => {
        const total = cost + stepCost(last, leg, ctx, inScope);
        const place = `${leg.to}|${leg.forward}`;
        if (!done.has(place) && total < (open.get(place)?.cost ?? Infinity)) open.set(place, { cost: total, way: [...way, leg] });
      });
  }
};

const costOf = (way: Way, ctx: AppContext, { inScope }: WayOptions): number =>
  way.reduce((sum, leg, i) => sum + stepCost(way[i - 1] ?? null, leg, ctx, inScope), 0);

/**
 * Up to a few different ways from one service to another, best first. Each alternative is the best way
 * without one leg or stop of the first, unless that makes it so long that it teaches nothing.
 */
export const findWays = (from: string, to: string, ctx: AppContext, options: WayOptions): Way[] => {
  if (from === to) return [];
  const first = cheapestWay(from, to, ctx, options);
  if (!first) return [];

  // Searching on past this cost would be most of the work, for ways that are not shown.
  const maxCost = costOf(first, ctx, options) + WAY_LIMITS.extraCost;
  const detours = [...stopsOf(first).slice(1, -1), ...first.map(legKey)];
  const found = [first, ...detours.map((ban) => cheapestWay(from, to, ctx, options, { banned: new Set([ban]), maxCost }))];
  const ways = new Map(found.filter((way) => way !== null).map((way) => [stopsOf(way).join(), { way, cost: costOf(way, ctx, options) }]));
  return [...ways.values()]
    .sort((a, b) => a.cost - b.cost)
    .slice(0, WAY_LIMITS.ways)
    .map(({ way }) => way);
};
