import { beforeEach, describe, expect, it } from 'vitest';
import { allReady, baseState, fixtureContext as ctx } from '../test/fixtures';
import { connectRouter } from './router';
import { createStore } from './store';

describe('connectRouter', () => {
  beforeEach(() => history.replaceState(null, '', '/'));

  it('keeps the view when an in-page link such as "Skip to map" is followed', () => {
    history.replaceState(null, '', '/#service=lambda&exam=saa');
    const store = createStore(baseState());
    connectRouter(store, ctx);

    history.pushState(null, '', '/#map-root');
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(store.get()).toMatchObject({ selected: 'lambda', exam: 'saa' });
    expect(window.location.hash).toBe('#service=lambda&exam=saa');
  });

  it('keeps the end of a trip that exists, and drops the one that does not', () => {
    history.replaceState(null, '', '/#route=lambda.nope&way=3');
    const store = createStore(baseState());
    connectRouter(store, ctx);
    expect(store.get()).toMatchObject({ mode: 'explore', trip: { from: 'lambda', to: null } });
  });

  describe('with a link to content that has not arrived', () => {
    const follow = (hash: string) => {
      history.replaceState(null, '', `/${hash}`);
      const store = createStore(baseState({ packs: {} }));
      connectRouter(store, ctx);
      return store;
    };

    it('opens the link at once, and corrects it when the content is there', () => {
      const store = follow('#tour=api&step=40');
      expect(store.get()).toMatchObject({ mode: 'stories', tour: { id: 'api', step: 39 } });
      expect(window.location.hash).toBe('#tour=api&step=40');

      store.set({ packs: allReady });
      expect(store.get().tour).toEqual({ id: 'api', step: 3 });
      expect(window.location.hash).toBe('#tour=api&step=4');
    });

    it('falls back to the overview when it turns out to point at nothing', () => {
      const store = follow('#concept=nope&exam=saa');
      expect(store.get().concept).toBe('nope');
      store.set({ packs: allReady });
      expect(store.get()).toMatchObject({ mode: 'explore', concept: null, exam: 'saa' });
      expect(window.location.hash).toBe('#exam=saa');
    });
  });
});
