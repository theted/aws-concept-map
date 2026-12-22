/** Service categories. They decide a service's color, and its zone in the architecture layout. */
export type CategoryId =
  | 'edge'
  | 'networking'
  | 'compute'
  | 'integration'
  | 'storage'
  | 'database'
  | 'analytics'
  | 'ai'
  | 'security'
  | 'governance'
  | 'management'
  | 'devtools'
  | 'migration'
  | 'enduser';

/** What kind of interaction a relationship describes. */
export type RelationType = 'network' | 'invoke' | 'data' | 'security' | 'ops';

/** Where a resource of this service lives. */
export type Scope = 'global' | 'regional' | 'vpc' | 'zonal' | 'hybrid';

/** How much capacity and server care is left to you. */
export type Management = 'self' | 'managed' | 'serverless' | 'control';

export type ExamId = 'clf' | 'saa' | 'dva' | 'soa' | 'sap';

/** Ways to arrange the same tiles into zones. */
export type GroupingId = 'architecture' | 'scope' | 'management' | 'exam';

/** What the side panel offers when no service, story or comparison is open. */
export type Mode = 'explore' | 'stories' | 'compare' | 'practice';

export interface Resource {
  title: string;
  url: string;
}

/** Shown when AWS has limited or ended access to a service. */
export interface ServiceStatus {
  label: string;
  note: string;
  url: string;
}

export interface Service {
  name: string;
  fullName: string;
  /** Two-to-three word "what is it" shown on the map tile */
  tagline: string;
  category: CategoryId;
  scope: Scope;
  management: Management;
  /** The situation that calls for this service, in one sentence */
  pickWhen: string;
  status?: ServiceStatus;
  summary: string;
  keyPoints: string[];
  extendedDescription: string;
  resources: Resource[];
}

export type ServiceMap = Readonly<Record<string, Service>>;

/** Directed relationship that reads as a sentence: `${from} ${verb} ${to}` */
export interface Connection {
  from: string;
  to: string;
  type: RelationType;
  verb: string;
}

export interface TourStep {
  service: string;
  text: string;
  /** Services this step connects from on the map. Defaults to the previous step. */
  links?: string[];
}

export type TourGoal = 'build' | 'resilience' | 'network' | 'data' | 'security' | 'move';

export interface Tour {
  id: string;
  title: string;
  goal: TourGoal;
  summary: string;
  steps: TourStep[];
  /** The trade-off or trap to remember, shown on the last step */
  watchOut: string;
}

export interface TourPosition {
  id: string;
  /** Zero-based step index */
  step: number;
}

export interface Comparison {
  id: string;
  title: string;
  question: string;
  services: { service: string; trait: string }[];
  /** "If the question says … pick …" */
  clues: { clue: string; service: string }[];
  takeaway: string;
}

export interface Exam {
  id: ExamId;
  code: string;
  short: string;
  name: string;
  level: 'Foundational' | 'Associate' | 'Professional';
  passingScore: number;
  scoredQuestions: number;
  url: string;
  domains: { title: string; weight: number }[];
  /** Services the official exam guide names, directly or through a parent service */
  services: string[];
}

export type QuestionGoal = 'secure' | 'resilient' | 'performance' | 'cost' | 'operations';

/** A scenario answered by picking a tile on the map. */
export interface Question {
  service: string;
  goal: QuestionGoal;
  prompt: string;
  why: string;
}

export interface Quiz {
  /** Indexes into the question list, in play order */
  order: readonly number[];
  index: number;
  /** Picked service id, or '' when the answer was revealed without a guess */
  picked: string | null;
  hint: boolean;
  /** Question indexes answered wrongly or revealed */
  missed: readonly number[];
}

export type ThemeName = 'light' | 'dark';

/**
 * Panel layers stack: an open service covers a tour, comparison or quiz without ending it,
 * so closing the service returns to where the user was.
 */
export interface AppState {
  mode: Mode;
  grouping: GroupingId;
  /** Limits the map to services in scope for one exam */
  exam: ExamId | null;
  selected: string | null;
  /** Tile under the pointer or keyboard focus — used for previews */
  hovered: string | null;
  /** Edge emphasized from the panel (hovering a relationship row) */
  focusedEdge: string | null;
  query: string;
  tour: TourPosition | null;
  comparison: string | null;
  quiz: Quiz | null;
  hiddenTypes: readonly RelationType[];
  showAllEdges: boolean;
  /** Small screens: panel opened manually to show the current mode's list */
  guideOpen: boolean;
  theme: ThemeName;
}
