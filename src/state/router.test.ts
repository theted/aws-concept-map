import { beforeEach, describe, expect, it } from 'vitest';
import { baseState, fixtureContext as ctx } from '../test/fixtures';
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
});
