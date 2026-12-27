import type { ConceptTheme } from './conceptTypes';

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

export type ExamId = 'clf' | 'aif' | 'saa' | 'dva' | 'soa' | 'dea' | 'mla' | 'sap';

/** Ways to arrange the same tiles into zones. */
export type GroupingId = 'architecture' | 'scope' | 'management' | 'exam';

/** What the side panel offers when no service, concept, story or comparison is open. */
export type Mode = 'explore' | 'concepts' | 'stories' | 'compare' | 'practice';

export interface Resource {
  title: string;
  url: string;
}

/** Shown when AWS is replacing an exam. */
export interface Status {
  label: string;
  note: string;
  url: string;
}

/** AWS closing a service, or a part of one. Dates are ISO days. */
export interface Notice {
  /** The part that is closing; absent when it is the whole service */
  what?: string;
  /** From this day new customers cannot start */
  closed?: string;
  /** On this day AWS ends support */
  ends?: string;
  /** What AWS recommends instead, when its notice says */
  instead?: string;
  url: string;
  /** Further AWS pages, where `url` alone does not show the date */
  sources?: string[];
  /** When the notice was last compared with AWS */
  checked: string;
}

/** What the map shows of a service. Its texts come with its page. */
export interface Service {
  name: string;
  fullName: string;
  /** Two-to-three word "what is it" shown on the map tile */
  tagline: string;
  category: CategoryId;
  scope: Scope;
  management: Management;
  notices?: Notice[];
}

export interface ServicePage {
  /** The situation that calls for this service, in one sentence */
  pickWhen: string;
  summary: string;
  /** One concrete use, with a who and a what */
  example: string;
  keyPoints: string[];
  extendedDescription: string;
  resources: Resource[];
}

export type ServiceMap = Readonly<Record<string, Service>>;
export type PageMap = Readonly<Record<string, ServicePage>>;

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

export type * from './conceptTypes';

/**
 * Content that is loaded when a view needs it. The pages of the services, everything to browse
 * (stories, comparisons and cards of the concepts), the practice questions, and concept texts by theme.
 */
export type PackId = 'pages' | 'learn' | 'questions' | ConceptTheme;

/** Absent until a pack has been asked for and has arrived, or failed to. */
export type Packs = Readonly<Partial<Record<PackId, 'ready' | 'failed'>>>;

export interface Exam {
  id: ExamId;
  code: string;
  short: string;
  name: string;
  level: 'Foundational' | 'Associate' | 'Professional';
  /** One line for the list of exams */
  focus: string;
  /** What it covers in broad terms, in a few sentences */
  about: string;
  /** Experience the official guide expects */
  experience: string;
  /** All questions, including the ones that do not count */
  questions: number;
  minutes: number;
  passingScore: number;
  scoredQuestions: number;
  url: string;
  status?: Status;
  /** `tasks` is the number of task statements in the guide */
  domains: { title: string; weight: number; tasks: number }[];
  /** Services the official exam guide names, directly or through a parent service */
  services: string[];
  /** Closures of things the guide names that have no tile here */
  notices?: Notice[];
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

/** A walk over the map from one service to another. An end is null until the user has picked it. */
export interface Trip {
  from: string | null;
  to: string | null;
  /** Which of the possible ways is shown, best first */
  way: number;
}

/** How often each pair of services was mistaken for one another, keyed `a.b` */
export type Mixups = Readonly<Record<string, number>>;

export type ThemeName = 'light' | 'dark';

/**
 * Panel layers stack: an open service covers a concept, tour, comparison, trip or quiz without ending it,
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
  concept: string | null;
  trip: Trip | null;
  /** Keeps every tile in place while a trip is shown, instead of only its stops */
  wholeMap: boolean;
  quiz: Quiz | null;
  /** Saved between visits */
  mixups: Mixups;
  hiddenTypes: readonly RelationType[];
  showAllEdges: boolean;
  /** Small screens: panel opened manually to show the current mode's list */
  guideOpen: boolean;
  packs: Packs;
  theme: ThemeName;
}
