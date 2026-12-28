import { EDGE_GEOMETRY } from '../../config/constants';

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EdgeGeometry {
  d: string;
  mid: Point;
}

const center = ({ x, y, w, h }: Box): Point => ({ x: x + w / 2, y: y + h / 2 });

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

const round = (n: number): number => Math.round(n * 10) / 10;

const fmt = ({ x, y }: Point): string => `${round(x)} ${round(y)}`;

/**
 * Where a ray from the box center in direction (dx, dy) leaves the box, pushed out by `gap`.
 * Each edge exits toward its target, so many edges on one tile fan out instead of sharing a point.
 */
export const borderPoint = (box: Box, dx: number, dy: number, gap = 0): Point => {
  const c = center(box);
  const length = Math.hypot(dx, dy) || 1;
  const scaleX = dx === 0 ? Infinity : box.w / 2 / Math.abs(dx);
  const scaleY = dy === 0 ? Infinity : box.h / 2 / Math.abs(dy);
  const t = Math.min(scaleX, scaleY);
  return { x: c.x + dx * t + (dx / length) * gap, y: c.y + dy * t + (dy / length) * gap };
};

/** A quadratic passes through `mid` at t = 0.5 when its control point sits twice as far from the chord. */
const curve = (start: Point, mid: Point, end: Point): EdgeGeometry => {
  const control = { x: 2 * mid.x - (start.x + end.x) / 2, y: 2 * mid.y - (start.y + end.y) / 2 };
  return { d: `M ${fmt(start)} Q ${fmt(control)} ${fmt(end)}`, mid: { x: round(mid.x), y: round(mid.y) } };
};

/** Space between two boxes along one axis; negative when they overlap on it. */
const spaceBetween = (a: number, aSize: number, b: number, bSize: number): number => Math.max(b - (a + aSize), a - (b + bSize));

/**
 * To a neighbor across the corner: out of the edge that faces its row, one turn, and in at its side.
 * That crosses the tile between them, which lets lines through while it is dimmed. The way back crosses
 * the tile on the other side of the corner.
 */
const aroundCorner = (a: Box, b: Box): EdgeGeometry => {
  const [ca, cb] = [center(a), center(b)];
  const { gap } = EDGE_GEOMETRY;
  const [right, down] = [Math.sign(cb.x - ca.x), Math.sign(cb.y - ca.y)];
  const start = { x: ca.x + (right * a.w) / 4, y: ca.y + down * (a.h / 2 + gap) };
  const end = { x: cb.x - right * (b.w / 2 + gap), y: cb.y };
  // Halfway along a quadratic whose control point is the corner of the turn.
  return curve(start, { x: (3 * start.x + end.x) / 4, y: (start.y + 3 * end.y) / 4 }, end);
};

/**
 * Around the side of two neighboring boxes, from edge to edge. As with other edges, the way back takes
 * the other side: down passes on the left, up on the right, rightward below and leftward above.
 */
const detour = (a: Box, b: Box): EdgeGeometry => {
  const [ca, cb] = [center(a), center(b)];
  const { gap, detour: swing } = EDGE_GEOMETRY;
  const isStacked = Math.abs(cb.x - ca.x) < Math.min(a.w, b.w) / 2;
  if (isStacked) {
    const side = cb.y > ca.y ? -1 : 1;
    const edge = ({ x, w }: Box): number => (side < 0 ? x : x + w) + side * gap;
    const x = side < 0 ? Math.min(edge(a), edge(b)) : Math.max(edge(a), edge(b));
    return curve({ x: edge(a), y: ca.y }, { x: x + side * swing, y: (ca.y + cb.y) / 2 }, { x: edge(b), y: cb.y });
  }
  const side = cb.x > ca.x ? 1 : -1;
  const edge = ({ y, h }: Box): number => (side < 0 ? y : y + h) + side * gap;
  const y = side < 0 ? Math.min(edge(a), edge(b)) : Math.max(edge(a), edge(b));
  // From the halves that face each other: from center to center it would cross the names in the next row.
  const reach = (cb.x - ca.x) / 4;
  return curve({ x: ca.x + reach, y: edge(a) }, { x: (ca.x + cb.x) / 2, y: y + side * swing }, { x: cb.x - reach, y: edge(b) });
};

/** The way around for boxes with no room for a line between them; `null` when there is room. */
const neighborPath = (a: Box, b: Box): EdgeGeometry | null => {
  const spaces = [spaceBetween(a.x, a.w, b.x, b.w), spaceBetween(a.y, a.h, b.y, b.h)];
  if (Math.max(...spaces) >= EDGE_GEOMETRY.near) return null;
  return Math.min(...spaces) < 0 ? detour(a, b) : aroundCorner(a, b);
};

/**
 * Gently arced quadratic curve between two boxes, plus its midpoint for a label.
 * The arc always bends to the same side of the travel direction, so A→B and B→A separate.
 */
export const edgePath = (a: Box, b: Box): EdgeGeometry => {
  const around = neighborPath(a, b);
  if (around) return around;

  const ca = center(a);
  const cb = center(b);
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  const start = borderPoint(a, dx, dy, EDGE_GEOMETRY.gap);
  const end = borderPoint(b, -dx, -dy, EDGE_GEOMETRY.gap);

  const length = Math.hypot(end.x - start.x, end.y - start.y) || 1;
  const bend = clamp(length * EDGE_GEOMETRY.bend, 0, EDGE_GEOMETRY.maxBend);
  const normal = { x: -(end.y - start.y) / length, y: (end.x - start.x) / length };
  const chordMid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  return curve(start, { x: chordMid.x + normal.x * bend, y: chordMid.y + normal.y * bend }, end);
};

/** Element box relative to an origin rect, ignoring scroll (both move together). */
export const relativeBox = (el: Element, origin: DOMRect): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
};
