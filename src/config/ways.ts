import type { CategoryId, RelationType } from '../types';

/**
 * How the map finds the way from one service to another. Requests, events and data make the best story,
 * so following those is cheap. Almost everything is linked to IAM or CloudWatch, which would make
 * every answer "both are watched by CloudWatch": true, and useless.
 */
export const WAY_COST: Readonly<{
  along: Record<RelationType, number>;
  against: Record<RelationType, number>;
  through: Partial<Record<CategoryId, number>>;
  perLink: number;
  splitting: number;
  meeting: number;
  closed: number;
  outOfScope: number;
}> = {
  along: { network: 1, invoke: 1, data: 1, security: 2.5, ops: 2.5 },
  /** "Lambda reads from S3" is also how data gets from S3 to Lambda, so data hardly minds */
  against: { network: 2, invoke: 2, data: 1.25, security: 3, ops: 3 },
  /** Extra for passing through a service of these kinds */
  through: { security: 2.5, governance: 2.5, management: 2.5, devtools: 1 },
  /** Extra per line of a service on the way: a hub that touches everything says little about these two */
  perLink: 0.03,
  /** Arriving against an arrow and leaving with one: a third service uses both */
  splitting: 2.5,
  /** Arriving with an arrow and leaving against one: both use a third service that keeps no data */
  meeting: 1.5,
  closed: 2,
  outOfScope: 3,
};

/** Kinds of services where one puts data and another picks it up. */
export const MEETING_PLACES: ReadonlySet<CategoryId> = new Set(['storage', 'database', 'analytics']);

export const WAY_LIMITS = {
  /** How many ways to offer */
  ways: 3,
  /** How much worse than the best way an alternative may be */
  extraCost: 1.75,
} as const;

/** Offered before the first pick. Each crosses a few zones, and shows a design that exams ask about. */
export const EXAMPLE_TRIPS: readonly (readonly [string, string])[] = [
  ['route53', 'dynamodb'],
  ['kinesis', 'athena'],
  ['cloudfront', 'aurora'],
];
