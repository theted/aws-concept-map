import type { Exam, GroupingId, Management, Scope, Service } from '../types';
import { CATEGORIES, CATEGORY_IDS, type MapColumn } from './categories';
import { MANAGEMENT, SCOPES } from './facets';

export interface ZoneMeta {
  id: string;
  label: string;
  blurb: string;
  /** CSS color for the frame and label */
  color: string;
  /** Symbol id in the icon sprite, for the corner tag */
  icon?: string;
  /** Only used by the `columns` layout */
  column?: MapColumn;
  /** Id of the zone this one is drawn inside */
  parent?: string;
  /** AWS diagrams draw Region and Availability Zone borders dashed */
  dashed?: boolean;
}

export interface Grouping {
  id: GroupingId;
  label: string;
  /** What the arrangement teaches, shown in the panel */
  description: string;
  layout: 'columns' | 'stack';
  zones: readonly ZoneMeta[];
  zoneOf: (id: string, service: Service, exams: readonly Exam[]) => string;
}

const SCOPE_FRAMES: Record<Scope, Pick<ZoneMeta, 'color' | 'icon' | 'parent' | 'dashed'>> = {
  global: { color: 'var(--frame-cloud)', icon: 'frame-cloud' },
  regional: { color: 'var(--frame-region)', icon: 'frame-region', dashed: true },
  vpc: { color: 'var(--frame-vpc)', icon: 'frame-vpc', parent: 'regional' },
  zonal: { color: 'var(--frame-region)', parent: 'vpc', dashed: true },
  hybrid: { color: 'var(--frame-site)', icon: 'frame-site' },
};

const MANAGEMENT_COLORS: Record<Management, string> = {
  self: 'var(--cat-compute)',
  managed: 'var(--cat-networking)',
  serverless: 'var(--cat-migration)',
  control: 'var(--frame-site)',
};

/**
 * Exam levels nest in practice: each level assumes the ones before it. AI Practitioner is foundational too,
 * but it is a branch of its own, so what it adds to Cloud Practitioner gets a separate zone.
 */
const examZone = (id: string, exams: readonly Exam[]): string => {
  const named = exams.filter(({ services }) => services.includes(id));
  const levels = named.map(({ level }) => level);
  if (named.some((exam) => exam.id === 'aif') && !named.some((exam) => exam.id === 'clf')) return 'ai-practitioner';
  if (levels.includes('Foundational')) return 'foundational';
  if (levels.includes('Associate')) return 'associate';
  return levels.includes('Professional') ? 'professional' : 'beyond';
};

export const GROUPINGS: Readonly<Record<GroupingId, Grouping>> = {
  architecture: {
    id: 'architecture',
    label: 'Architecture',
    description:
      'Read it top to bottom to follow a request: users reach the front door, cross your network to compute, and end in data. The sides apply to everything in between.',
    layout: 'columns',
    zones: CATEGORY_IDS.map((id) => ({
      id,
      label: CATEGORIES[id].label,
      blurb: CATEGORIES[id].blurb,
      column: CATEGORIES[id].column,
      color: `var(--cat-${id})`,
      icon: `zone-${id}`,
    })),
    zoneOf: (_, { category }) => category,
  },
  scope: {
    id: 'scope',
    label: 'Where it lives',
    description:
      'The frames nest as they do in an AWS diagram. The deeper a service sits, the more of its availability is your job: anything in a single Availability Zone needs a twin in another.',
    layout: 'stack',
    zones: (Object.keys(SCOPES) as Scope[]).map((id) => ({ id, ...SCOPES[id], ...SCOPE_FRAMES[id] })),
    zoneOf: (_, { scope }) => scope,
  },
  management: {
    id: 'management',
    label: 'What you manage',
    description:
      'When an exam question asks for the least operational effort, the answer usually sits further down this map. When it asks for full control, look at the top.',
    layout: 'stack',
    zones: (Object.keys(MANAGEMENT) as Management[]).map((id) => ({
      id,
      ...MANAGEMENT[id],
      color: MANAGEMENT_COLORS[id],
    })),
    zoneOf: (_, { management }) => management,
  },
  exam: {
    id: 'exam',
    label: 'Exam level',
    description:
      'Each service sits at the first level where an exam guide names it. Learn the top group first: every other exam builds on it.',
    layout: 'stack',
    zones: [
      { id: 'foundational', label: 'Foundational', blurb: 'Named in Cloud Practitioner', color: 'var(--cat-storage)' },
      { id: 'ai-practitioner', label: 'Added in AI Practitioner', blurb: 'Some of these return in later exams', color: 'var(--cat-ai)' },
      { id: 'associate', label: 'Added at Associate', blurb: 'Solutions Architect, Developer or CloudOps Engineer', color: 'var(--cat-networking)' },
      { id: 'professional', label: 'Added at Professional', blurb: 'Solutions Architect Professional', color: 'var(--cat-compute)' },
      { id: 'beyond', label: 'Not named in these exams', blurb: 'Useful to know', color: 'var(--frame-site)' },
    ],
    zoneOf: (id, _, exams) => examZone(id, exams),
  },
};

export const GROUPING_IDS = Object.keys(GROUPINGS) as GroupingId[];
