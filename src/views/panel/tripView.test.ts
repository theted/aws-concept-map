import { beforeEach, describe, expect, it, vi } from 'vitest';
import { baseState } from '../../test/fixtures';
import { setupPanel } from '../../test/panel';
import type { AppState } from '../../types';

describe('the panel of a trip', () => {
  let env: ReturnType<typeof setupPanel>;
  const show = (from: string | null, to: string | null, rest: Partial<AppState> = {}) =>
    env.view.render(baseState({ trip: { from, to, way: 0 }, ...rest }));
  const text = (selector: string) => [...env.root.querySelectorAll(selector)].map((el) => el.textContent?.replace(/\s+/g, ' ').trim());

  beforeEach(() => {
    env = setupPanel();
  });

  it('asks for the start, then for the end', () => {
    show(null, null);
    expect(text('.is-next')).toEqual(['Start Select a tile, or search']);
    show('apigw', null);
    expect(text('.trip-stop')).toEqual(['1 API Gateway Managed APIs Change', 'End Select a tile, or search']);
  });

  it('reads as directions, with whole sentences where the way goes against an arrow', () => {
    show('iam', 'apigw');
    expect(text('.panel-title')).toEqual(['IAM to API Gateway']);
    expect(text('.trip-name')).toEqual(['IAM', 'Lambda', 'API Gateway']);
    expect(text('.trip-leg')).toEqual(['grants a role to', 'API Gateway invokes Lambda']);
    expect(text('.panel-context')).toEqual(['2 steps']);
  });

  it('spotlights a leg, opens a stop, and changes or swaps the ends', () => {
    show('apigw', 'ddb');
    env.root.querySelector('.trip-leg')!.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(env.callbacks.onFocusEdge).toHaveBeenCalledWith('apigw->lambda');
    env.click('[data-service="lambda"]');
    expect(env.callbacks.onSelect).toHaveBeenCalledWith('lambda');

    env.click('[aria-label="Change the start"]');
    env.click('[aria-label="Change the end"]');
    env.click('[aria-label="Swap direction"]');
    expect(vi.mocked(env.callbacks.onTrip).mock.calls).toEqual([['.ddb'], ['apigw.'], ['ddb.apigw']]);
    env.click('[data-action="whole-map"]');
    expect(env.callbacks.onWholeMap).toHaveBeenCalled();
  });

  it('explains why there is no way, and how to get one', () => {
    show('apigw', 'ddb', { hiddenTypes: ['data', 'invoke'] });
    expect(env.root.textContent).toContain('some kinds of lines are turned off');
    env.click('[data-action="all-types"]');
    expect(env.callbacks.onAllTypes).toHaveBeenCalled();
  });

  it('can start from the overview and from a service', () => {
    env.view.render(baseState());
    env.click('[data-trip]');
    env.view.render(baseState({ selected: 'lambda' }));
    env.click('[data-trip]');
    expect(vi.mocked(env.callbacks.onTrip).mock.calls).toEqual([['.'], ['lambda.']]);
  });
});
