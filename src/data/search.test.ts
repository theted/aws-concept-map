import { describe, expect, it } from 'vitest';
import { fixtureServices } from '../test/fixtures';
import { searchServices } from './search';

describe('searchServices', () => {
  it('matches nothing for a blank query', () => {
    expect(searchServices(fixtureServices, '')).toEqual([]);
    expect(searchServices(fixtureServices, '   ')).toEqual([]);
  });

  it('matches names case-insensitively', () => {
    expect(searchServices(fixtureServices, 'LAMBDA')).toEqual(['lambda']);
  });

  it('matches taglines and full names', () => {
    expect(searchServices(fixtureServices, 'nosql')).toEqual(['ddb']);
    expect(searchServices(fixtureServices, 'amazon s3')).toEqual(['s3']);
  });

  it('requires every word to match', () => {
    expect(searchServices(fixtureServices, 'serverless code')).toEqual(['lambda']);
  });

  it('ranks name matches above tagline matches', () => {
    // Several taglines contain "s", but only S3's name starts with it
    expect(searchServices(fixtureServices, 's')[0]).toBe('s3');
  });

  it('ignores punctuation', () => {
    expect(searchServices(fixtureServices, 'api-gateway')).toEqual(['apigw']);
  });

  it('finds a feature that only the exam notes mention, after any name matches', () => {
    expect(searchServices(fixtureServices, 'deep dive')).toHaveLength(Object.keys(fixtureServices).length);
    expect(searchServices(fixtureServices, 'lambda dive')).toEqual([]);
    expect(searchServices(fixtureServices, 's3 point')).toEqual(['s3']);
  });

  it('keeps a search for a service by name to that service, not every page mentioning it', () => {
    const mentions = { ...fixtureServices, iam: { ...fixtureServices.iam, keyPoints: ['Grants Lambda a role'] } };
    expect(searchServices(mentions, 'lambda')).toEqual(['lambda']);
    expect(searchServices(mentions, 'grants lambda')).toEqual(['iam']);
  });
});
