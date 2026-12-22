import type { Management, Mode, QuestionGoal, Scope, TourGoal } from '../types';

/** Labels for the enumerated facts about services, stories and questions. */

export interface FacetMeta {
  label: string;
  blurb: string;
}

export const SCOPES: Readonly<Record<Scope, FacetMeta>> = {
  global: { label: 'Global', blurb: 'One setup covers every Region' },
  regional: { label: 'Region', blurb: 'AWS spreads it over several Availability Zones for you' },
  vpc: { label: 'VPC', blurb: 'Lives in your private network. Place it in two or more zones to survive losing one' },
  zonal: { label: 'Availability Zone', blurb: 'Tied to one zone. If the zone fails, so does the resource' },
  hybrid: { label: 'Outside the Region', blurb: 'On your premises, at a partner site or in a nearby city' },
};

export const MANAGEMENT: Readonly<Record<Management, FacetMeta>> = {
  self: { label: 'You run the servers', blurb: 'You choose the size, patch the operating system and plan for failure' },
  managed: { label: 'AWS runs it, you size it', blurb: 'You pick instances, nodes or devices, and AWS maintains them' },
  serverless: { label: 'Nothing to size', blurb: 'Capacity follows demand and there are no servers to care for' },
  control: { label: 'Rules, plans and reports', blurb: 'No workload runs here. You configure or read it' },
};

export const TOUR_GOALS: Readonly<Record<TourGoal, string>> = {
  build: 'Build an app',
  resilience: 'Stay available',
  data: 'Data and AI',
  network: 'Networking',
  security: 'Security and accounts',
  move: 'Migrate and save',
};

export const QUESTION_GOALS: Readonly<Record<QuestionGoal, string>> = {
  secure: 'Security',
  resilient: 'Resilience',
  performance: 'Performance',
  cost: 'Cost',
  operations: 'Operations',
};

export const MODES: Readonly<Record<Mode, string>> = {
  explore: 'Explore',
  stories: 'Stories',
  compare: 'Compare',
  practice: 'Practice',
};

export const MODE_IDS = Object.keys(MODES) as Mode[];
