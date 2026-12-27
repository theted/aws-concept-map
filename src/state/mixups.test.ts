import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MIXUPS_STORAGE_KEY } from '../config/constants';
import { findComparison, mixId } from '../data/comparisons';
import { allReady, baseState, fixtureContext as ctx } from '../test/fixtures';
import { answerQuiz } from './actions';
import { loadMixups, recordAnswer, saveMixups, topMixups } from './mixups';
import { createQuiz } from './quiz';
import { sanitizeRoute } from './router';
import { parseHash } from './url';

describe('mix-ups', () => {
  // Newer Node versions have their own, unusable `localStorage` that hides the DOM's.
  beforeEach(() => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
  });

  it('counts a pair in either direction, and counts it down on a right answer', () => {
    const twice = recordAnswer(recordAnswer({}, 'lambda', 'ddb'), 'ddb', 'lambda');
    expect(twice).toEqual({ 'ddb.lambda': 2 });
    expect(recordAnswer(twice, 'lambda', 'lambda')).toEqual({ 'ddb.lambda': 1 });
    expect(recordAnswer({ 'ddb.lambda': 1 }, 'ddb', 'ddb')).toEqual({});
    expect(recordAnswer(twice, 's3', '')).toBe(twice);
  });

  it('lists the most confused pair first', () => {
    expect(topMixups({ 'ddb.s3': 1, 'iam.lambda': 3 }, 1)).toEqual([['iam', 'lambda']]);
  });

  it('records only the first pick of a question', () => {
    const state = baseState({ mode: 'practice', quiz: createQuiz([0]) });
    const first = { ...state, ...answerQuiz(ctx, 'ddb')(state) };
    expect(first.mixups).toEqual({ 'ddb.lambda': 1 });
    expect(answerQuiz(ctx, 's3')(first)).toEqual({});
  });

  it('survives a visit, and shrugs off a damaged or older value', () => {
    expect(loadMixups()).toEqual({});
    saveMixups({ 'ddb.lambda': 2 });
    expect(loadMixups()).toEqual({ 'ddb.lambda': 2 });
    localStorage.setItem(MIXUPS_STORAGE_KEY, 'not json');
    expect(loadMixups()).toEqual({});
    localStorage.setItem(MIXUPS_STORAGE_KEY, '{"ddb.lambda":"many","x":1,"a.b":1}');
    expect(loadMixups()).toEqual({ 'a.b': 1 });
  });

  it('turns a pair into a comparison with a link that opens again', () => {
    const id = mixId('ddb', 'lambda');
    expect(findComparison(ctx, id)?.clues.map(({ service }) => service)).toEqual(['lambda', 'ddb']);
    expect(sanitizeRoute(parseHash(`#compare=${id}`), ctx, allReady).comparison).toBe(id);
    ['mix.ddb.nothing', 'mix.ddb.ddb', 'mix.constructor.ddb'].forEach((bad) =>
      expect(findComparison(ctx, bad)).toBeUndefined()
    );
  });
});
