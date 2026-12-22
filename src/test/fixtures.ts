import { createContext } from '../state/context';
import type { AppState, Comparison, Connection, Exam, Question, Service, ServiceMap, Tour } from '../types';

/** Small, hand-checkable dataset so state/view tests don't depend on the real content. */

const service = (name: string, category: Service['category'], tagline = `${name} tagline`): Service => ({
  name,
  fullName: `Amazon ${name}`,
  tagline,
  category,
  scope: 'regional',
  management: 'serverless',
  pickWhen: `You need ${name}`,
  summary: `${name} summary`,
  keyPoints: [`${name} point`],
  extendedDescription: `${name} deep dive`,
  resources: [{ title: `${name} docs`, url: `https://example.com/${name.toLowerCase()}` }],
});

export const fixtureServices: ServiceMap = {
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

const exam = (id: Exam['id'], level: Exam['level'], services: string[]): Exam => ({
  id,
  code: `${id.toUpperCase()}-C01`,
  short: id,
  name: `${id} exam`,
  level,
  passingScore: 700,
  scoredQuestions: 50,
  url: 'https://example.com/exam',
  domains: [{ title: 'Everything', weight: 100 }],
  services,
});

export const fixtureExams: Exam[] = [
  exam('clf', 'Foundational', ['lambda', 'iam']),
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
  connections: fixtureConnections,
  tours: fixtureTours,
  comparisons: fixtureComparisons,
  exams: fixtureExams,
  questions: fixtureQuestions,
});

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
  quiz: null,
  hiddenTypes: [],
  showAllEdges: false,
  guideOpen: false,
  theme: 'dark',
  ...overrides,
});
