import { describe, expect, it } from 'vitest';
import { baseState, fixtureContext as ctx } from '../test/fixtures';
import type { AppState, Quiz } from '../types';
import { deriveMapView } from './derive';
import { createQuiz } from './quiz';

const statusOf = (state: ReturnType<typeof baseState>, id: string) => deriveMapView(state, ctx).tiles.get(id)!;
const edgeIds = (state: ReturnType<typeof baseState>) => deriveMapView(state, ctx).edges.map(({ id }) => id);

describe('deriveMapView — overview', () => {
  it('shows nothing highlighted or drawn at rest', () => {
    const view = deriveMapView(baseState(), ctx);
    expect(view.edges).toEqual([]);
    expect([...view.tiles.values()].every((t) => !t.dimmed && !t.selected && !t.relation)).toBe(true);
  });

  it('draws every link faintly when "show all" is on', () => {
    const view = deriveMapView(baseState({ showAllEdges: true }), ctx);
    expect(view.edges).toHaveLength(4);
    expect(view.edges.every(({ emphasis }) => emphasis === 'faint')).toBe(true);
  });

  it('filters out tiles that do not match the search', () => {
    expect(statusOf(baseState({ query: 'lambda' }), 's3').filtered).toBe(true);
    expect(statusOf(baseState({ query: 'lambda' }), 'lambda').filtered).toBe(false);
  });
});

describe('deriveMapView — selection', () => {
  const selected = baseState({ selected: 'lambda' });

  it('marks the selection, its neighbors and dims the rest', () => {
    expect(statusOf(selected, 'lambda')).toMatchObject({ selected: true, dimmed: false });
    expect(statusOf(selected, 'apigw')).toMatchObject({ relation: 'invoke', dimmed: false });
    expect(statusOf(selected, 'iam').relation).toBe('security');
    expect(statusOf(selected, 's3')).toMatchObject({ relation: null, dimmed: true });
  });

  it('draws the selection\'s links', () => {
    expect(edgeIds(selected).sort()).toEqual(['apigw->lambda', 'ddb->lambda', 'iam->lambda', 'lambda->ddb']);
  });

  it('respects hidden relationship types', () => {
    const state = baseState({ selected: 'lambda', hiddenTypes: ['security'] });
    expect(edgeIds(state)).not.toContain('iam->lambda');
    expect(statusOf(state, 'iam').dimmed).toBe(true);
  });

  it('spotlights both directions when hovering a neighbor, with labels', () => {
    const focus = deriveMapView(baseState({ selected: 'lambda', hovered: 'ddb' }), ctx).edges.filter(
      (e) => e.emphasis === 'focus'
    );
    expect(focus.map(({ label }) => label)).toEqual(['Lambda writes to DynamoDB', 'DynamoDB streams to Lambda']);
  });

  it('spotlights the edge focused from the panel', () => {
    const edges = deriveMapView(baseState({ selected: 'lambda', focusedEdge: 'iam->lambda' }), ctx).edges;
    expect(edges.find(({ id }) => id === 'iam->lambda')?.emphasis).toBe('focus');
    expect(edges.find(({ id }) => id === 'apigw->lambda')?.emphasis).toBe('normal');
  });

  it('previews on hover when nothing is selected', () => {
    const state = baseState({ hovered: 'apigw' });
    expect(statusOf(state, 'apigw')).toMatchObject({ preview: true, selected: false });
    expect(statusOf(state, 'ddb').dimmed).toBe(true);
    expect(edgeIds(state)).toEqual(['apigw->lambda']);
  });
});

describe('deriveMapView — tour', () => {
  const state = baseState({ tour: { id: 'api', step: 1 } });

  it('numbers tour tiles, selects the current step and dims the rest', () => {
    expect(statusOf(state, 'apigw')).toMatchObject({ step: 1, selected: false, dimmed: false });
    expect(statusOf(state, 'lambda')).toMatchObject({ step: 2, selected: true });
    expect(statusOf(state, 's3')).toMatchObject({ step: null, dimmed: true });
  });

  it('draws tour links with emphasis by progress', () => {
    const edges = deriveMapView(state, ctx).edges;
    expect(edges.map(({ id, kind, emphasis }) => [id, kind, emphasis])).toEqual([
      ['tour:apigw->lambda', 'tour', 'focus'],
      ['tour:lambda->ddb', 'tour', 'faint'],
    ]);
  });

  it('ignores hover while touring', () => {
    expect(edgeIds(baseState({ tour: { id: 'api', step: 3 }, hovered: 's3' }))).toEqual([
      'tour:apigw->lambda',
      'tour:lambda->ddb',
    ]);
  });
});

describe('deriveMapView: layers', () => {
  it('shows a service opened on top of a tour with its own links', () => {
    const state = baseState({ tour: { id: 'api', step: 1 }, selected: 'iam' });
    expect(edgeIds(state)).toEqual(['iam->lambda']);
    expect(statusOf(state, 'apigw').step).toBeNull();
  });
});

describe('deriveMapView: concept', () => {
  const state = baseState({ mode: 'concepts', concept: 'state' });

  it('lights up the services of the concept and the links between them', () => {
    expect(statusOf(state, 'ddb')).toMatchObject({ preview: true, dimmed: false });
    expect(statusOf(state, 'iam').dimmed).toBe(true);
    expect(edgeIds(state).sort()).toEqual(['ddb->lambda', 'lambda->ddb']);
  });

  it('keeps its services on the map when the exam filter leaves them out', () => {
    expect(statusOf({ ...state, exam: 'clf' }, 'ddb').hidden).toBe(false);
  });
});

describe('deriveMapView: grouping and exam filter', () => {
  it('places tiles in the zones of the grouping', () => {
    const zone = (grouping: AppState['grouping'], id: string) => deriveMapView(baseState({ grouping }), ctx).zones.get(id);
    expect(zone('architecture', 'lambda')).toBe('compute');
    expect(zone('scope', 's3')).toBe('global');
    expect(zone('management', 's3')).toBe('control');
    expect(['iam', 'ddb', 'apigw', 's3'].map((id) => zone('exam', id))).toEqual([
      'foundational',
      'associate',
      'professional',
      'beyond',
    ]);
  });

  it('gives what AI Practitioner adds to Cloud Practitioner its own zone', () => {
    const exams = ctx.exams.map((exam) => (exam.id === 'aif' ? { ...exam, services: ['lambda', 'ddb'] } : exam));
    const { zones } = deriveMapView(baseState({ grouping: 'exam' }), { ...ctx, exams });
    expect(zones.get('lambda')).toBe('foundational');
    expect(zones.get('ddb')).toBe('ai-practitioner');
  });

  it('hides services outside the exam, and links to them', () => {
    const state = baseState({ exam: 'clf', selected: 'lambda' });
    expect(statusOf(state, 'ddb').hidden).toBe(true);
    expect(statusOf(state, 'iam').hidden).toBe(false);
    expect(edgeIds(state)).toEqual(['iam->lambda']);
  });

  it('keeps what the user is working with', () => {
    expect(statusOf(baseState({ exam: 'clf', selected: 's3' }), 's3').hidden).toBe(false);
    expect(statusOf(baseState({ exam: 'clf', tour: { id: 'api', step: 0 } }), 'ddb').hidden).toBe(false);
    expect(statusOf(baseState({ exam: 'clf', comparison: 'stores' }), 's3').hidden).toBe(false);
  });
});

describe('deriveMapView: comparison', () => {
  it('highlights the candidates and dims the rest', () => {
    const state = baseState({ mode: 'compare', comparison: 'stores' });
    expect(statusOf(state, 'ddb')).toMatchObject({ preview: true, dimmed: false });
    expect(statusOf(state, 'lambda').dimmed).toBe(true);
  });
});

describe('deriveMapView: practice', () => {
  const playing = (quiz: Partial<Quiz> = {}, rest: Partial<AppState> = {}) =>
    baseState({ mode: 'practice', quiz: { ...createQuiz([0, 1]), ...quiz }, ...rest });

  it('gives nothing away before an answer, even on hover', () => {
    const view = deriveMapView(playing({}, { hovered: 'lambda' }), ctx);
    expect(view.edges).toEqual([]);
    expect([...view.tiles.values()].every((t) => !t.dimmed && !t.preview && !t.verdict)).toBe(true);
  });

  it('narrows to the category on a hint', () => {
    expect(statusOf(playing({ hint: true }), 'lambda').dimmed).toBe(false);
    expect(statusOf(playing({ hint: true }), 's3').dimmed).toBe(true);
  });

  it('marks the right answer and a wrong pick', () => {
    const state = playing({ picked: 's3' });
    expect(statusOf(state, 'lambda').verdict).toBe('right');
    expect(statusOf(state, 's3').verdict).toBe('wrong');
    expect(statusOf(state, 'iam')).toMatchObject({ verdict: null, dimmed: true });
  });
});
