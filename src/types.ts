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

export type ExamId = 'clf' | 'aif' | 'saa' | 'dva' | 'soa' | 'sap';

/** Ways to arrange the same tiles into zones. */
export type GroupingId = 'architecture' | 'scope' | 'management' | 'exam';

/** What the side panel offers when no service, concept, story or comparison is open. */
export type Mode = 'explore' | 'concepts' | 'stories' | 'compare' | 'practice';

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

export type ConceptTheme = 'cloud' | 'security' | 'network' | 'resilience' | 'data' | 'cost' | 'delivery' | 'ml' | 'genai';

interface FigureBase {
  caption: string;
}

/** Steps in order. `loop` says why the last one leads back to the first. */
export interface FlowFigure extends FigureBase {
  kind: 'flow';
  steps: { label: string; note?: string; service?: string }[];
  loop?: string;
}

/** Options along one measure, drawn as bars. Levels only matter relative to each other. */
export interface ScaleFigure extends FigureBase {
  kind: 'scale';
  measure: string;
  steps: { label: string; note: string; level: number }[];
}

/** Boxes inside boxes, outermost first. `frame` borrows the look of that group in AWS diagrams. */
export interface NestFigure extends FigureBase {
  kind: 'nest';
  layers: { label: string; note?: string; frame?: 'region' | 'vpc' | 'zone' }[];
}

export interface SplitFigure extends FigureBase {
  kind: 'split';
  sides: { title: string; items: string[] }[];
}

/** A small table. Cells whose text is in `mark` stand out. */
export interface GridFigure extends FigureBase {
  kind: 'grid';
  columns: string[];
  rows: { label: string; cells: string[] }[];
  mark?: string[];
}

export type Figure = FlowFigure | ScaleFigure | NestFigure | SplitFigure | GridFigure;

/** An idea that exams test apart from any one service, such as RAG or recovery objectives. */
export interface Concept {
  id: string;
  theme: ConceptTheme;
  /** Task statements it covers in each exam guide, main one first. "2.1" belongs to the second domain. */
  tasks: Partial<Record<ExamId, string[]>>;
  title: string;
  summary: string;
  figure: Figure;
  terms: { term: string; meaning: string }[];
  /** Tiles where the idea shows up in AWS, most important first */
  services: { service: string; role: string }[];
  /** Questions to answer in your head before opening the answer */
  checks: { question: string; answer: string }[];
  remember: string;
}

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
  /** `tasks` is the number of task statements in the guide */
  domains: { title: string; weight: number; tasks: number }[];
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
 * Panel layers stack: an open service covers a concept, tour, comparison or quiz without ending it,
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
  quiz: Quiz | null;
  hiddenTypes: readonly RelationType[];
  showAllEdges: boolean;
  /** Small screens: panel opened manually to show the current mode's list */
  guideOpen: boolean;
  theme: ThemeName;
}
