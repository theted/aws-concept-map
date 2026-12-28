import { describe, expect, it } from 'vitest';
import { EMPTY_ROUTE, isMinorChange, parseHash, sameRoute, toHash, type Route } from './url';

const route = (overrides: Partial<Route>): Route => ({ ...EMPTY_ROUTE, ...overrides });

describe('parseHash', () => {
  it('reads a service (format shared before the redesign)', () => {
    expect(parseHash('#service=lambda')).toEqual(route({ service: 'lambda' }));
  });

  it('reads a tour with a 1-based step', () => {
    expect(parseHash('#tour=data-lake&step=3')).toEqual(
      route({ mode: 'stories', tour: { id: 'data-lake', step: 2 } })
    );
  });

  it('defaults a missing or bad step to the first', () => {
    expect(parseHash('#tour=x').tour?.step).toBe(0);
    expect(parseHash('#tour=x&step=abc').tour?.step).toBe(0);
    expect(parseHash('#tour=x&step=-4').tour?.step).toBe(0);
  });

  it('reads a trip with either end still open', () => {
    expect(parseHash('#route=lambda.iam&way=2')).toEqual(route({ trip: { from: 'lambda', to: 'iam', way: 1 } }));
    expect(parseHash('#route=lambda.').trip).toEqual({ from: 'lambda', to: null, way: 0 });
    expect(parseHash('#route=.').trip).toEqual({ from: null, to: null, way: 0 });
  });

  it('returns the empty route for empty or unknown hashes', () => {
    expect(parseHash('')).toEqual(EMPTY_ROUTE);
    expect(parseHash('#foo=bar')).toEqual(EMPTY_ROUTE);
    expect(parseHash('#service=')).toEqual(EMPTY_ROUTE);
  });
});

describe('toHash', () => {
  it('round-trips with parseHash', () => {
    const routes = [
      route({ service: 'iam' }),
      route({ mode: 'stories', tour: { id: 'three-tier', step: 4 }, exam: 'saa' }),
      route({ mode: 'compare', comparison: 'caching', grouping: 'scope' }),
      route({ mode: 'concepts', concept: 'rag', exam: 'aif' }),
      route({ trip: { from: 'route53', to: 'dynamodb', way: 2 }, exam: 'saa' }),
      route({ trip: { from: null, to: 'dynamodb', way: 0 } }),
      route({ mode: 'practice' }),
      EMPTY_ROUTE,
    ];
    routes.forEach((r) => expect(parseHash(toHash(r))).toEqual(r));
  });

  it('produces no hash for the overview', () => {
    expect(toHash(EMPTY_ROUTE)).toBe('');
  });

  it('encodes ids', () => {
    expect(toHash(route({ service: 'a b' }))).toBe('#service=a%20b');
  });
});

describe('route comparison', () => {
  const tourStep = (step: number) => route({ mode: 'stories', tour: { id: 't', step } });

  it('compares routes by value', () => {
    expect(sameRoute(tourStep(1), tourStep(1))).toBe(true);
    expect(sameRoute(tourStep(1), tourStep(2))).toBe(false);
  });

  it('treats steps within one tour and map rearrangements as minor', () => {
    expect(isMinorChange(tourStep(1), tourStep(2))).toBe(true);
    expect(isMinorChange(route({ service: 'iam' }), route({ service: 'iam', grouping: 'scope', exam: 'clf' }))).toBe(true);
  });

  it('treats every change to a trip as minor, but not opening one', () => {
    const trip = (from: string, to: string | null) => route({ trip: { from, to, way: 0 } });
    expect(isMinorChange(trip('iam', null), trip('s3', 'iam'))).toBe(true);
    expect(isMinorChange(EMPTY_ROUTE, trip('iam', null))).toBe(false);
    expect(isMinorChange(trip('iam', 's3'), route({ service: 'iam' }))).toBe(false);
  });

  it('gives new content its own history entry', () => {
    expect(isMinorChange(EMPTY_ROUTE, tourStep(0))).toBe(false);
    expect(isMinorChange(tourStep(0), route({ mode: 'stories', tour: { id: 'other', step: 0 } }))).toBe(false);
    expect(isMinorChange(EMPTY_ROUTE, route({ service: 'iam' }))).toBe(false);
    expect(isMinorChange(tourStep(1), { ...tourStep(1), service: 'iam' })).toBe(false);
  });
});
