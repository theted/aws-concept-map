import { createContext } from '../state/context';
import type { AppState, Comparison, Concept, Connection, Exam, PackId, Question, Service, ServicePage, Tour } from '../types';

/** Small, hand-checkable dataset so state/view tests don't depend on the real content. */

type FullService = Service & ServicePage;

const service = (name: string, category: Service['category'], tagline = `${name} tagline`): FullService => ({
  name,
  fullName: `Amazon ${name}`,
  tagline,
  category,
  scope: 'regional',
  management: 'serverless',
  pickWhen: `You need ${name}`,
  summary: `${name} summary`,
  example: `A shop uses ${name}`,
  keyPoints: [`${name} point`],
  extendedDescription: `${name} deep dive`,
  resources: [{ title: `${name} docs`, url: `https://example.com/${name.toLowerCase()}` }],
});

export const fixtureServices: Record<string, FullService> = {
  apigw: service('API Gateway', 'edge', 'Managed APIs'),
  lambda: service('Lambda', 'compute', 'Serverless code'),
  ddb: service('DynamoDB', 'database', 'Serverless NoSQL'),
  iam: service('IAM', 'security', 'Who can do what'),
  s3: { ...service('S3', 'storage', 'Object storage'), scope: 'global', management: 'control' },
};

export const fixtureConnections: Connection[] = [
  { from: 'apigw', to: 'lambda', type: 'invoke', verb: 'invokes' },
  { from: 'lambda', to: 'ddb', type: 'data', verb: 'writes to' },
  { from: 'ddb', to: 'lambda', type: 'invoke', verb: 'streams to' },
  { from: 'iam', to: 'lambda', type: 'security', verb: 'grants a role to' },
];

export const fixtureTours: Tour[] = [
  {
    id: 'api',
    title: 'API',
    goal: 'build',
    summary: 'An API',
    steps: [
      { service: 'apigw', text: 'Requests arrive' },
      { service: 'lambda', text: 'Code runs' },
      { service: 'iam', links: [], text: 'Permissions' },
      { service: 'ddb', links: ['lambda'], text: 'Data saved' },
    ],
    watchOut: 'Mind the cold start',
  },
];

export const fixtureComparisons: Comparison[] = [
  {
    id: 'stores',
    title: 'Where to keep data',
    question: 'Rows or files?',
    services: [
      { service: 'ddb', trait: 'Items by key' },
      { service: 's3', trait: 'Files' },
    ],
    clues: [{ clue: 'Millions of small lookups', service: 'ddb' }],
    takeaway: 'Use both together',
  },
];

export const fixtureConcepts: Concept[] = [
  {
    id: 'state',
    theme: 'data',
    tasks: { aif: ['1.1'], clf: ['1.2'] },
    title: 'State',
    summary: 'What a system remembers',
    example: { situation: 'A cart is empty after a restart', solution: 'Keep it in a table' },
    snippet: { caption: 'Save a cart', language: 'Python', code: 'if a < b:\n    save(cart)' },
    figure: { kind: 'flow', caption: 'A request', steps: [{ label: 'Ask' }, { label: 'Store', service: 'ddb' }], loop: 'Again' },
    terms: [{ term: 'Stateless', meaning: 'Remembers nothing' }],
    services: [
      { service: 'ddb', role: 'Keeps the state' },
      { service: 'lambda', role: 'Keeps none' },
    ],
    checks: [{ question: 'Does a function remember?', answer: 'Not between calls' }],
    remember: 'Keep state outside the code',
  },
  {
    id: 'access',
    theme: 'security',
    tasks: { aif: ['1.2'], clf: ['1.1'] },
    title: 'Access',
    summary: 'Who may do what',
    example: { situation: 'A job reads files', solution: 'Give it a role' },
    figure: { kind: 'grid', caption: 'Who', columns: ['May'], rows: [{ label: 'Admin', cells: ['Yes'] }], mark: ['Yes'] },
    terms: [{ term: 'Role', meaning: 'A set of permissions' }],
    services: [{ service: 'iam', role: 'Grants it' }],
    checks: [{ question: 'Who grants access?', answer: 'IAM' }],
    remember: 'Give as little as possible',
  },
];

const exam = (id: Exam['id'], level: Exam['level'], services: string[]): Exam => ({
  id,
  code: `${id.toUpperCase()}-C01`,
  short: id,
  name: `${id} exam`,
  level,
  focus: `What ${id} is for`,
  about: `All about ${id}`,
  experience: 'A year',
  questions: 65,
  minutes: 90,
  passingScore: 700,
  scoredQuestions: 50,
  url: 'https://example.com/exam',
  domains: [{ title: 'Everything', weight: 100, tasks: 2 }],
  services,
});

export const fixtureExams: Exam[] = [
  exam('clf', 'Foundational', ['lambda', 'iam']),
  exam('aif', 'Foundational', ['lambda']),
  exam('saa', 'Associate', ['lambda', 'iam', 'ddb']),
  exam('sap', 'Professional', ['lambda', 'apigw']),
];

export const fixtureQuestions: Question[] = [
  { service: 'lambda', goal: 'cost', prompt: 'Run code now and then', why: 'It scales to zero' },
  { service: 'ddb', goal: 'performance', prompt: 'Fast lookups', why: 'It is a key-value store' },
  { service: 's3', goal: 'cost', prompt: 'Keep files', why: 'It stores objects' },
];

export const fixtureContext = createContext({
  services: fixtureServices,
  pages: fixtureServices,
  connections: fixtureConnections,
  tours: fixtureTours,
  comparisons: fixtureComparisons,
  concepts: fixtureConcepts,
  conceptBodies: Object.fromEntries(fixtureConcepts.map((concept) => [concept.id, concept])),
  exams: fixtureExams,
  questions: fixtureQuestions,
});

/** Everything has arrived, as it has a moment after the page opens. */
export const allReady = Object.fromEntries(
  (['pages', 'learn', 'questions', 'data', 'security'] satisfies PackId[]).map((id) => [id, 'ready' as const])
);

export const baseState = (overrides: Partial<AppState> = {}): AppState => ({
  mode: 'explore',
  grouping: 'architecture',
  exam: null,
  selected: null,
  hovered: null,
  focusedEdge: null,
  query: '',
  tour: null,
  comparison: null,
  concept: null,
  trip: null,
  wholeMap: false,
  quiz: null,
  mixups: {},
  hiddenTypes: [],
  showAllEdges: false,
  guideOpen: false,
  packs: allReady,
  theme: 'dark',
  ...overrides,
});
