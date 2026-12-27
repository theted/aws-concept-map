import { describe, expect, it } from 'vitest';
import { stopsOf } from '../data/ways';
import { baseState, fixtureContext as ctx } from '../test/fixtures';
import type { AppState, Trip } from '../types';
import { chooseWay, closeTop, openTrip, pickService, selectService } from './actions';
import { deriveMapView } from './derive';
import { isFolded, shownWay, tripWays, wayIndex } from './trip';

const trip = (from: string | null, to: string | null, way = 0): Trip => ({ from, to, way });
const inTrip = (from: string | null, to: string | null, rest: Partial<AppState> = {}) =>
  baseState({ trip: trip(from, to), wholeMap: true, ...rest });
const viewOf = (state: AppState) => deriveMapView(state, ctx);

describe('picking the ends', () => {
  it('fills the start first, then the end', () => {
    const started = baseState({ ...openTrip({ from: null, to: null }) });
    expect(pickService('apigw')(started)).toEqual({ trip: trip('apigw', null) });
    expect(pickService('ddb')(inTrip('apigw', null))).toEqual({ trip: trip('apigw', 'ddb') });
    expect(pickService('apigw')(inTrip(null, 'ddb'))).toEqual({ trip: trip('apigw', 'ddb') });
  });

  it('does not lead a service to itself', () => {
    expect(pickService('apigw')(inTrip('apigw', null))).toEqual({});
    expect(openTrip({ from: 's3', to: 's3' }).trip).toEqual(trip('s3', null));
  });

  it('opens services once both ends are there, and comes back to the trip', () => {
    const state = inTrip('apigw', 'ddb');
    expect(pickService('lambda')(state)).toMatchObject({ selected: 'lambda' });
    const reading = { ...state, ...selectService('lambda') };
    expect(closeTop(reading)).not.toHaveProperty('trip');
    expect(closeTop(state)).toMatchObject({ trip: null });
  });

  it('starts over with the best way when an end changes', () => {
    expect(chooseWay(1)(inTrip('apigw', 'ddb'))).toMatchObject({ trip: trip('apigw', 'ddb', 1) });
    expect(openTrip({ from: 'apigw', to: 'iam' }).trip?.way).toBe(0);
  });
});

describe('the way that is shown', () => {
  const stops = (state: AppState) => stopsOf(shownWay(state, ctx) ?? []);

  it('leads from one end to the other', () => {
    expect(stops(inTrip('apigw', 'ddb'))).toEqual(['apigw', 'lambda', 'ddb']);
  });

  it('leads to the tile under the pointer while an end is missing', () => {
    expect(stops(inTrip('apigw', null))).toEqual([]);
    expect(stops(inTrip('apigw', null, { hovered: 'ddb' }))).toEqual(['apigw', 'lambda', 'ddb']);
    expect(stops(inTrip(null, 'ddb', { hovered: 'iam' }))).toEqual(['iam', 'lambda', 'ddb']);
    expect(stops(inTrip('apigw', null, { hovered: 'apigw' }))).toEqual([]);
  });

  it('survives a link to a way that no longer exists', () => {
    const state = baseState({ trip: trip('apigw', 'ddb', 7) });
    expect(wayIndex(state, tripWays(state, ctx))).toBe(0);
    expect(stops(state)).toEqual(['apigw', 'lambda', 'ddb']);
  });
});

describe('a trip on the map', () => {
  it('numbers the stops and draws the legs in order, in the color of the line', () => {
    const { tiles, edges } = viewOf(inTrip('iam', 'apigw'));
    expect(['iam', 'lambda', 'apigw'].map((id) => tiles.get(id)?.step)).toEqual([1, 2, 3]);
    expect(tiles.get('s3')).toMatchObject({ step: null, dimmed: true });
    expect(edges).toMatchObject([
      { from: 'iam', to: 'lambda', kind: 'security', leg: { order: 0, againstArrow: false } },
      { from: 'apigw', to: 'lambda', kind: 'invoke', leg: { order: 1, againstArrow: true } },
    ]);
  });

  it('keeps every tile readable while an end is still to be picked', () => {
    const { tiles } = viewOf(inTrip('apigw', null, { hovered: 'ddb' }));
    expect([...tiles.values()].some(({ dimmed }) => dimmed)).toBe(false);
    expect(tiles.get('ddb')).toMatchObject({ preview: true, step: 3 });
  });

  it('spells out the leg that is pointed at in the panel', () => {
    const { edges } = viewOf(inTrip('apigw', 'ddb', { focusedEdge: 'apigw->lambda' }));
    expect(edges.map(({ emphasis, label }) => [emphasis, label])).toEqual([
      ['focus', 'API Gateway invokes Lambda'],
      ['normal', undefined],
    ]);
  });

  it('shows stops outside the exam, but not on a mere preview', () => {
    const exam = 'aif' as const;
    expect(viewOf(inTrip('apigw', 'ddb', { exam })).tiles.get('ddb')?.hidden).toBe(false);
    expect(viewOf(inTrip('lambda', null, { exam, hovered: 'ddb' })).tiles.get('ddb')?.hidden).toBe(true);
  });

  it('can stand on its own, until a service is opened', () => {
    const alone = inTrip('apigw', 'ddb', { wholeMap: false });
    const visible = (state: AppState) => [...viewOf(state).tiles].filter(([, { hidden }]) => !hidden).map(([id]) => id);
    expect(visible(alone)).toEqual(['apigw', 'lambda', 'ddb']);
    expect(visible({ ...alone, selected: 'lambda' })).toHaveLength(Object.keys(ctx.services).length);
    expect(isFolded(inTrip('apigw', null, { wholeMap: false, hovered: 'ddb' }), ctx)).toBe(false);
  });

  it('keeps the map when no line leads there', () => {
    const state = inTrip('apigw', 's3', { wholeMap: false });
    expect(isFolded(state, ctx)).toBe(false);
    expect(viewOf(state).tiles.get('s3')).toMatchObject({ selected: true, hidden: false });
  });
});
