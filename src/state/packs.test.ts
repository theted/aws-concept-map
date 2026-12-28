import { describe, expect, it } from 'vitest';
import { baseState, fixtureContext as ctx } from '../test/fixtures';
import { neededPacks, viewStatus } from './packs';

describe('neededPacks', () => {
  it('needs nothing for the map and the guide', () => {
    expect(neededPacks(baseState({ grouping: 'exam', exam: 'saa', hovered: 'lambda' }), ctx)).toEqual([]);
  });

  it('asks only for what the open view shows', () => {
    expect(neededPacks(baseState({ selected: 'lambda', mode: 'practice' }), ctx)).toEqual(['pages', 'learn']);
    expect(neededPacks(baseState({ mode: 'stories' }), ctx)).toEqual(['learn']);
    expect(neededPacks(baseState({ mode: 'practice' }), ctx)).toEqual(['questions', 'learn']);
    expect(neededPacks(baseState({ comparison: 'mix.ddb.lambda' }), ctx)).toContain('pages');
  });

  it('finds the theme of a concept once its card is here', () => {
    const state = baseState({ mode: 'concepts', concept: 'state' });
    expect(neededPacks(state, { ...ctx, concepts: [] })).toEqual(['learn']);
    expect(neededPacks(state, ctx)).toEqual(['learn', 'data']);
  });
});

describe('viewStatus', () => {
  it('waits for every pack, and fails when one did not arrive', () => {
    const view = { selected: 'lambda' };
    expect(viewStatus(baseState(view), ctx)).toBe('ready');
    expect(viewStatus(baseState({ ...view, packs: { pages: 'ready' } }), ctx)).toBe('loading');
    expect(viewStatus(baseState({ ...view, packs: { pages: 'ready', learn: 'failed' } }), ctx)).toBe('failed');
    expect(viewStatus(baseState({ packs: { learn: 'failed' } }), ctx)).toBe('ready');
  });
});
