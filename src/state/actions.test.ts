import { describe, expect, it } from 'vitest';
import { allReady, baseState, fixtureContext as ctx, fixtureTours } from '../test/fixtures';
import {
  activateTile,
  closeTop,
  goToStep,
  openComparison,
  openConcept,
  selectService,
  setExam,
  setMode,
  startTour,
  stepBy,
  toggleRelationType,
} from './actions';
import { createQuiz } from './quiz';
import { sanitizeRoute } from './router';
import { EMPTY_ROUTE } from './url';

const inTour = (step: number) => baseState({ mode: 'stories', tour: { id: 'api', step } });

describe('opening content', () => {
  it('a service covers the layer below without ending it', () => {
    const patch = selectService('lambda');
    expect(patch).toMatchObject({ selected: 'lambda', guideOpen: false });
    expect(patch).not.toHaveProperty('tour');
    expect(patch).not.toHaveProperty('comparison');
  });

  it('a story, comparison or concept replaces whatever was open and switches mode', () => {
    expect(startTour('api', 2)).toMatchObject({ mode: 'stories', tour: { id: 'api', step: 2 }, selected: null, comparison: null });
    expect(openComparison('stores')).toMatchObject({ mode: 'compare', comparison: 'stores', selected: null, tour: null });
    expect(openConcept('state')).toMatchObject({ mode: 'concepts', concept: 'state', selected: null, comparison: null });
    expect(startTour('api')).toMatchObject({ concept: null });
  });

  it('switching mode shows its start page but keeps a running quiz', () => {
    expect(setMode('stories')).toMatchObject({ mode: 'stories', selected: null, tour: null, guideOpen: true });
    expect(setMode('stories')).not.toHaveProperty('quiz');
  });

  it('changing the exam ends a running quiz', () => {
    expect(setExam('saa')).toEqual({ exam: 'saa', quiz: null });
  });
});

describe('closeTop', () => {
  it('closes a service first, then what was under it', () => {
    const both = { ...inTour(1), selected: 's3' };
    expect(closeTop(both)).toMatchObject({ selected: null });
    expect(closeTop(both)).not.toHaveProperty('tour');
    expect(closeTop(inTour(1))).toMatchObject({ tour: null });
    expect(closeTop(baseState({ mode: 'concepts', concept: 'state' }))).toMatchObject({ concept: null });
  });

  it('ends a quiz only from practice', () => {
    const quiz = createQuiz([0]);
    expect(closeTop(baseState({ mode: 'practice', quiz }))).toMatchObject({ quiz: null });
    expect(closeTop(baseState({ mode: 'explore', quiz }))).not.toHaveProperty('quiz');
  });
});

describe('tour navigation', () => {
  const at = (step: number) => ({ selected: null, tour: { id: 'api', step } });

  it('moves and clamps steps', () => {
    expect(stepBy(fixtureTours, 1)(inTour(0))).toEqual(at(1));
    expect(stepBy(fixtureTours, 1)(inTour(3))).toEqual(at(3));
    expect(stepBy(fixtureTours, -1)(inTour(0))).toEqual(at(0));
    expect(goToStep(fixtureTours, 2)(inTour(0))).toEqual(at(2));
  });

  it('does nothing outside a tour', () => {
    expect(stepBy(fixtureTours, 1)(baseState())).toEqual({});
  });
});

describe('activateTile', () => {
  it('jumps to the step when the tile is part of the current tour', () => {
    expect(activateTile(ctx, 'iam')(inTour(0))).toEqual({ tour: { id: 'api', step: 2 } });
  });

  it('opens tiles outside the tour on top of it', () => {
    const patch = activateTile(ctx, 's3')(inTour(0));
    expect(patch).toMatchObject({ selected: 's3' });
    expect(patch).not.toHaveProperty('tour');
  });

  it('toggles the selection outside tours', () => {
    expect(activateTile(ctx, 'lambda')(baseState())).toMatchObject({ selected: 'lambda' });
    expect(activateTile(ctx, 'lambda')(baseState({ selected: 'lambda' }))).toMatchObject({ selected: null });
  });

  it('answers the current question, and opens services once it is answered', () => {
    const state = baseState({ mode: 'practice', quiz: createQuiz([0]) });
    expect(activateTile(ctx, 's3')(state).quiz).toMatchObject({ picked: 's3', missed: [0] });
    const answered = { ...state, quiz: { ...createQuiz([0]), picked: 'lambda' } };
    expect(activateTile(ctx, 's3')(answered)).toMatchObject({ selected: 's3' });
  });
});

describe('toggleRelationType', () => {
  it('hides and shows a type', () => {
    expect(toggleRelationType('data')(baseState())).toEqual({ hiddenTypes: ['data'] });
    expect(toggleRelationType('data')(baseState({ hiddenTypes: ['data', 'ops'] }))).toEqual({ hiddenTypes: ['ops'] });
  });
});

describe('sanitizeRoute', () => {
  const route = (overrides: object) => ({ ...EMPTY_ROUTE, ...overrides });

  it('keeps valid routes and clamps tour steps', () => {
    const valid = route({ service: 'lambda', grouping: 'scope', exam: 'saa', mode: 'stories' });
    expect(sanitizeRoute(valid, ctx, allReady)).toEqual(valid);
    expect(sanitizeRoute(route({ mode: 'stories', tour: { id: 'api', step: 40 } }), ctx, allReady).tour).toEqual({ id: 'api', step: 3 });
  });

  it('drops unknown ids, and inherited names such as "constructor"', () => {
    const bad = route({ service: 'constructor', grouping: 'toString', exam: 'nope', mode: 'valueOf' });
    expect(sanitizeRoute(bad, ctx, allReady)).toEqual(EMPTY_ROUTE);
    expect(sanitizeRoute(route({ mode: 'stories', tour: { id: 'nope', step: 0 } }), ctx, allReady)).toEqual(EMPTY_ROUTE);
    expect(sanitizeRoute(route({ mode: 'compare', comparison: 'nope' }), ctx, allReady)).toEqual(EMPTY_ROUTE);
    expect(sanitizeRoute(route({ mode: 'concepts', concept: 'nope' }), ctx, allReady)).toEqual(EMPTY_ROUTE);
  });
});
