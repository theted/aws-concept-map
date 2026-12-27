/** Panel docks beside the map at and above this viewport width (matches styles/layout.css). */
export const DOCKED_PANEL_MIN_WIDTH = 1024;

/** A service page links to this many concepts, those where the service matters most. */
export const MAX_CONCEPT_LINKS = 6;

/** URL hash keys — `#service=` is kept compatible with links shared before the redesign. */
export const HASH_KEYS = {
  service: 'service',
  tour: 'tour',
  step: 'step',
  comparison: 'compare',
  concept: 'concept',
  trip: 'route',
  way: 'way',
  mode: 'view',
  grouping: 'group',
  exam: 'exam',
} as const;

export const THEME_STORAGE_KEY = 'aws-map-theme';
export const MIXUPS_STORAGE_KEY = 'aws-map-mixups';

/** Enough to work on in one sitting. */
export const MAX_MIXUPS_SHOWN = 5;

export const EDGE_GEOMETRY = {
  /** Sideways arc as a share of edge length — enough to separate overlapping lines */
  bend: 0.12,
  maxBend: 48,
  /** Space between a tile border and the line/arrow tip (px) */
  gap: 3,
  /** Tiles closer together than this have no room for a line between them, so it goes around (px) */
  near: 16,
  /** How far such a line swings out (px) */
  detour: 12,
} as const;

export const SEARCH_SHORTCUT = '/';
export const MAX_SEARCH_RESULTS = 8;

/** Questions per practice round: short enough to finish in one sitting. */
export const QUIZ_LENGTH = 10;

/** How long to wait before loading the rest in browsers that cannot say when they are idle. */
export const IDLE_FALLBACK_MS = 1500;

/** Duration of the tiles' move when the grouping or exam filter changes. */
export const REGROUP_MS = 520;
