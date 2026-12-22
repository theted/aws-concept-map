import { beforeEach, describe, expect, it, vi } from 'vitest';
import { baseState, fixtureContext as ctx } from '../../test/fixtures';
import { createQuiz } from '../../state/quiz';
import type { Quiz } from '../../types';
import { createPanelView, panelMode, type PanelCallbacks } from './panelView';

const setup = () => {
  const root = document.createElement('aside');
  document.body.replaceChildren(root);
  const callbacks: PanelCallbacks = {
    onSelect: vi.fn(),
    onTour: vi.fn(),
    onComparison: vi.fn(),
    onConcept: vi.fn(),
    onExam: vi.fn(),
    onStep: vi.fn(),
    onNext: vi.fn(),
    onPrev: vi.fn(),
    onClose: vi.fn(),
    onConcepts: vi.fn(),
    onPractice: vi.fn(),
    onStartQuiz: vi.fn(),
    onHint: vi.fn(),
    onReveal: vi.fn(),
    onNextQuestion: vi.fn(),
    onFocusEdge: vi.fn(),
  };
  const view = createPanelView(root, ctx, callbacks);
  const click = (selector: string) =>
    root.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  return { root, view, callbacks, click };
};

describe('panelMode', () => {
  it('puts an open service on top of a story, comparison or quiz', () => {
    const tour = { id: 'api', step: 0 };
    expect(panelMode(baseState())).toBe('browse');
    expect(panelMode(baseState({ tour }))).toBe('tour');
    expect(panelMode(baseState({ selected: 'lambda', tour }))).toBe('service');
    expect(panelMode(baseState({ comparison: 'stores' }))).toBe('comparison');
    expect(panelMode(baseState({ concept: 'state' }))).toBe('concept');
    expect(panelMode(baseState({ concept: 'state', selected: 'ddb' }))).toBe('service');
    expect(panelMode(baseState({ mode: 'practice', quiz: createQuiz([0]) }))).toBe('quiz');
  });
});

describe('createPanelView', () => {
  let env: ReturnType<typeof setup>;
  beforeEach(() => {
    env = setup();
  });

  it('offers exams on the start page, and details once one is active', () => {
    env.view.render(baseState());
    expect(env.root.dataset.mode).toBe('browse');
    expect(env.root.textContent).toContain('5 services and 4 relationships');
    env.click('[data-exam="saa"]');
    expect(env.callbacks.onExam).toHaveBeenCalledWith('saa');

    env.view.render(baseState({ exam: 'saa' }));
    expect(env.root.textContent).toContain('SAA-C01');
    expect(env.root.querySelectorAll('.domain')).toHaveLength(1);
  });

  it('lists stories by goal and opens one', () => {
    env.view.render(baseState({ mode: 'stories' }));
    expect([...env.root.querySelectorAll('.section-title')].map((el) => el.textContent)).toEqual(['Build an app']);
    env.click('[data-tour="api"]');
    expect(env.callbacks.onTour).toHaveBeenCalledWith('api', 0);
  });

  it('lists comparisons and renders one with its clues', () => {
    env.view.render(baseState({ mode: 'compare' }));
    env.click('[data-comparison="stores"]');
    expect(env.callbacks.onComparison).toHaveBeenCalledWith('stores');

    env.view.render(baseState({ mode: 'compare', comparison: 'stores' }));
    expect(env.root.querySelectorAll('.trait')).toHaveLength(2);
    env.click('.clue [data-service="ddb"]');
    expect(env.callbacks.onSelect).toHaveBeenCalledWith('ddb');
  });

  it('describes an exam: what it covers, how it works and where to start', () => {
    env.view.render(baseState());
    expect([...env.root.querySelectorAll('.exam-level')].map((el) => el.textContent)).toEqual([
      'Foundational',
      'Associate',
      'Professional',
    ]);
    expect(env.root.querySelector('[data-exam="clf"]')?.textContent).toContain('What clf is for');

    env.view.render(baseState({ exam: 'aif' }));
    expect(env.root.querySelector('.panel-title')?.textContent).toBe('aif exam');
    expect(env.root.querySelector('.lead')?.textContent).toBe('All about aif');
    expect(env.root.querySelector('.facts')?.textContent).toContain('65 questions in 90 minutes');
    env.click('[data-action="concepts"]');
    expect(env.callbacks.onConcepts).toHaveBeenCalled();
    env.click('[data-action="practice"]');
    expect(env.callbacks.onPractice).toHaveBeenCalled();

    env.view.render(baseState({ exam: 'saa' }));
    expect(env.root.querySelector('[data-action="concepts"]')).toBeNull();
  });

  it('lists concepts by theme, or by the domains of the chosen exam', () => {
    env.view.render(baseState({ mode: 'concepts' }));
    expect([...env.root.querySelectorAll('.theme-name')].map((el) => el.textContent)).toEqual([
      'Security and governance',
      'Compute, storage and data',
    ]);
    env.view.render(baseState({ mode: 'concepts', exam: 'clf' }));
    expect(env.root.querySelector('.section-title')?.textContent).toBe('Everything100%');
    expect([...env.root.querySelectorAll('.card-title')].map((el) => el.textContent)).toEqual(['Access', 'State']);
    env.click('[data-concept="state"]');
    expect(env.callbacks.onConcept).toHaveBeenCalledWith('state');
  });

  it('returns to the same place in a long list', () => {
    env.view.render(baseState({ mode: 'concepts' }));
    env.root.querySelector('#theme-data')!.setAttribute('open', '');
    env.root.scrollTop = 240;
    env.view.render(baseState({ mode: 'concepts', concept: 'state' }));
    expect(env.root.scrollTop).toBe(0);
    env.view.render(baseState({ mode: 'concepts' }));
    expect(env.root.querySelector<HTMLDetailsElement>('#theme-data')?.open).toBe(true);
    expect(env.root.querySelector<HTMLDetailsElement>('#theme-security')?.open).toBe(false);
    expect(env.root.scrollTop).toBe(240);
  });

  it('renders a concept with its figure, terms, services, hidden answers and the next one', () => {
    env.view.render(baseState({ mode: 'concepts', concept: 'state', exam: 'aif' }));
    expect(env.root.querySelector('.panel-context')?.textContent).toBe('Compute, storage and data');
    expect([...env.root.querySelectorAll('.flow-step .fig-label')].map((el) => el.textContent)).toEqual(['Ask', 'Store']);
    expect(env.root.querySelector('.flow-return')?.textContent).toBe('Again');
    expect(env.root.querySelector('.term dt')?.textContent).toBe('Stateless');
    expect(env.root.querySelector<HTMLDetailsElement>('.check')?.open).toBe(false);
    expect([...env.root.querySelectorAll('.exam-tag')].map((el) => el.textContent)).toEqual(['CLF-C01 1.2', 'AIF-C01 1.1']);
    env.click('.trait [data-service="ddb"]');
    expect(env.callbacks.onSelect).toHaveBeenCalledWith('ddb');
    env.click('.next-link');
    expect(env.callbacks.onConcept).toHaveBeenCalledWith('access');

    // Last one of the exam: nothing comes next.
    env.view.render(baseState({ mode: 'concepts', concept: 'access', exam: 'aif' }));
    expect(env.root.querySelector('.fig-grid .is-marked')?.textContent).toBe('Yes');
    expect(env.root.querySelector('.next-link')).toBeNull();
  });

  it('links a service to the concepts behind it', () => {
    env.view.render(baseState({ selected: 'iam' }));
    env.click('.chip[data-concept="access"]');
    expect(env.callbacks.onConcept).toHaveBeenCalledWith('access');
  });

  it('asks, explains and scores questions', () => {
    const quiz = createQuiz([1]);
    const practice = (overrides: Partial<Quiz>) => baseState({ mode: 'practice', quiz: { ...quiz, ...overrides } });

    env.view.render(practice({}));
    expect(env.root.querySelector('.quiz-prompt')?.textContent).toBe('Fast lookups');
    expect(env.root.textContent).not.toContain('DynamoDB');

    env.view.render(practice({ picked: 's3', missed: [1] }));
    expect(env.root.querySelector('.verdict-title')?.textContent).toBe('Not S3');
    expect(env.root.querySelector('.verdict')?.textContent).toContain('It is a key-value store');

    env.view.render(practice({ index: 1, missed: [1] }));
    expect(env.root.querySelector('.panel-title')?.textContent).toBe('0 of 1 correct');
  });

  it('keeps keyboard focus on a control that survives a re-render', () => {
    env.view.render(baseState({ tour: { id: 'api', step: 0 } }));
    env.root.querySelector<HTMLElement>('[data-action="next"]')!.focus();
    env.view.render(baseState({ tour: { id: 'api', step: 1 } }));
    expect((document.activeElement as HTMLElement).dataset.action).toBe('next');
  });

  it('renders service details with relationships as sentences', () => {
    env.view.render(baseState({ selected: 'lambda' }));
    expect(env.root.querySelector('.panel-title')?.textContent).toBe('Lambda');
    expect(env.root.querySelector('.full-name')?.textContent).toBe('Amazon Lambda');
    const rows = [...env.root.querySelectorAll('.rel-row')].map((row) => row.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows).toContain('API Gateway invokes Lambda');
    expect(rows).toContain('Lambda writes to DynamoDB');
    expect(env.root.querySelectorAll('.rel-group')).toHaveLength(3);
  });

  it('navigates to related services and spotlights their edge', () => {
    env.view.render(baseState({ selected: 'lambda' }));
    const row = env.root.querySelector<HTMLElement>('[data-edge="iam->lambda"]')!;
    row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(env.callbacks.onSelect).toHaveBeenCalledWith('iam');
    row.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    expect(env.callbacks.onFocusEdge).toHaveBeenCalledWith('iam->lambda');
  });

  it('links to tours that feature the service', () => {
    env.view.render(baseState({ selected: 'ddb' }));
    env.click('.chip[data-tour]');
    expect(env.callbacks.onTour).toHaveBeenCalledWith('api', 3);
  });

  it('escapes content', () => {
    const root = document.createElement('div');
    const evil = { ...ctx, services: { ...ctx.services, x: { ...ctx.services.s3, name: '<img src=x onerror=alert(1)>' } } };
    createPanelView(root, evil, env.callbacks).render(baseState({ selected: 'x' }));
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('.panel-title')?.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('renders tour progress and navigation', () => {
    env.view.render(baseState({ tour: { id: 'api', step: 1 } }));
    expect(env.root.querySelector('.panel-context')?.textContent).toBe('Step 2 of 4');
    expect(env.root.querySelector('.step.is-current .step-name')?.textContent).toBe('Lambda');
    expect(env.root.querySelectorAll('.step.is-done')).toHaveLength(1);

    env.click('[data-action="next"]');
    env.click('[data-action="prev"]');
    env.click('.step-head[data-step="3"]');
    expect(env.callbacks.onNext).toHaveBeenCalled();
    expect(env.callbacks.onPrev).toHaveBeenCalled();
    expect(env.callbacks.onStep).toHaveBeenCalledWith(3);
  });

  it('offers Finish on the last step and disables Back on the first', () => {
    env.view.render(baseState({ tour: { id: 'api', step: 3 } }));
    expect(env.root.querySelector('[data-action="close"].btn')?.textContent).toBe('Finish');
    expect(env.root.textContent).toContain('Mind the cold start');
    env.view.render(baseState({ tour: { id: 'api', step: 0 } }));
    expect(env.root.querySelector<HTMLButtonElement>('[data-action="prev"]')?.disabled).toBe(true);
  });

  it('only re-renders when the content changes', () => {
    env.view.render(baseState({ selected: 'lambda' }));
    const body = env.root.querySelector('.panel-body');
    env.view.render(baseState({ selected: 'lambda', hovered: 's3', query: 'x' }));
    expect(env.root.querySelector('.panel-body')).toBe(body);
  });
});
