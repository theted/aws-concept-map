import { describe, expect, it } from 'vitest';
import { EXAMPLE_TRIPS, WAY_LIMITS } from '../config/ways';
import { createContext } from '../state/context';
import * as content from '../test/content';
import { fixtureServices } from '../test/fixtures';
import type { Connection, RelationType } from '../types';
import { findWays, stopsOf } from './ways';

/** `a>b:data` is a line from a to b. */
const mapOf = (...lines: string[]) => {
  const connections = lines.map((line): Connection => {
    const [, from, to, type] = /(\w+)>(\w+):(\w+)/.exec(line)!;
    return { from, to, type: type as RelationType, verb: 'uses' };
  });
  return createContext({ services: fixtureServices, connections, exams: [] });
};

const all = { hiddenTypes: [] };
const stops = (ways: ReturnType<typeof findWays>) => ways.map((way) => stopsOf(way).join(' '));

describe('findWays', () => {
  it('follows lines from stop to stop', () => {
    const [way] = findWays('apigw', 'ddb', mapOf('apigw>lambda:invoke', 'lambda>ddb:data'), all);
    expect(stopsOf(way)).toEqual(['apigw', 'lambda', 'ddb']);
    expect(way.map(({ forward }) => forward)).toEqual([true, true]);
  });

  it('can go against an arrow, and says so', () => {
    const [way] = findWays('ddb', 'lambda', mapOf('lambda>ddb:data'), all);
    expect(way).toMatchObject([{ from: 'ddb', to: 'lambda', forward: false, connection: { from: 'lambda', to: 'ddb' } }]);
  });

  it('takes a longer way over a shortcut through a service that is linked to everything', () => {
    const ctx = mapOf('iam>apigw:security', 'iam>ddb:security', 'apigw>lambda:invoke', 'lambda>ddb:data');
    expect(stops(findWays('apigw', 'ddb', ctx, all))[0]).toBe('apigw lambda ddb');
  });

  it('prefers two services that meet in a store over two that share a user', () => {
    const ctx = mapOf('apigw>s3:data', 'ddb>s3:data', 'lambda>apigw:data', 'lambda>ddb:data');
    expect(stops(findWays('apigw', 'ddb', ctx, all))[0]).toBe('apigw s3 ddb');
  });

  it('leaves out lines that are turned off', () => {
    const ctx = mapOf('apigw>lambda:invoke', 'lambda>ddb:data');
    expect(findWays('apigw', 'ddb', ctx, { hiddenTypes: ['data'] })).toEqual([]);
  });

  it('avoids services outside the exam when there is another way', () => {
    const ctx = mapOf('apigw>lambda:invoke', 'lambda>ddb:data', 'apigw>s3:data', 's3>iam:data', 'iam>ddb:data');
    const inScope = new Set(['apigw', 's3', 'iam', 'ddb']);
    expect(stops(findWays('apigw', 'ddb', mapOf('apigw>lambda:invoke', 'lambda>ddb:data'), { ...all, inScope }))).toEqual(['apigw lambda ddb']);
    expect(stops(findWays('apigw', 'ddb', ctx, all))[0]).toBe('apigw lambda ddb');
  });

  it('has nothing to say about a service and itself', () => {
    expect(findWays('s3', 's3', mapOf('s3>ddb:data'), all)).toEqual([]);
  });
});

describe('the real map', () => {
  const ctx = createContext(content);
  const ids = Object.keys(ctx.services);

  it('has a way from the front door to every other service', () => {
    expect(ids.filter((id) => id !== 'route53' && findWays('route53', id, ctx, all).length === 0)).toEqual([]);
  });

  it.each(EXAMPLE_TRIPS)('shows different ways from %s to %s, without passing a place twice', (from, to) => {
    const ways = findWays(from, to, ctx, all);
    expect(ways.length).toBeGreaterThan(1);
    expect(ways.length).toBeLessThanOrEqual(WAY_LIMITS.ways);
    expect(new Set(stops(ways)).size).toBe(ways.length);
    ways.map(stopsOf).forEach((way) => {
      expect([way[0], way.at(-1)]).toEqual([from, to]);
      expect(new Set(way).size).toBe(way.length);
    });
  });

  it('answers with the design from the textbook', () => {
    expect(stops(findWays('route53', 'dynamodb', ctx, all))).toContain('route53 cloudfront apigateway lambda dynamodb');
    expect(stops(findWays('cloudfront', 'aurora', ctx, all))[0]).toBe('cloudfront elb ec2 aurora');
  });
});
