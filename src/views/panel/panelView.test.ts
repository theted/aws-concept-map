import { beforeEach, describe, expect, it } from 'vitest';
import { baseState, fixtureContext as ctx } from '../../test/fixtures';
import { setupPanel } from '../../test/panel';
import { createQuiz } from '../../state/quiz';
import type { Quiz } from '../../types';
import { createPanelView, panelMode } from './panelView';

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
  let env: ReturnType<typeof setupPanel>;
  beforeEach(() => {
    env = setupPanel();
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
  });

  describe('while content is on its way', () => {
    it('opens a service with what the map knows, and fills in the rest when it is here', () => {
      env.view.render(baseState({ selected: 'lambda', packs: {} }));
      expect(env.root.querySelector('.panel-title')?.textContent).toBe('Lambda');
      expect(env.root.querySelector('[role="status"]')?.textContent).toBe('Loading…');
      expect(env.root.querySelector('[data-action="close"]')).not.toBeNull();

      env.view.render(baseState({ selected: 'lambda' }));
      expect(env.root.querySelector('[role="status"]')).toBeNull();
      expect(env.root.querySelector('.lead')?.textContent).toBe('Lambda summary');
    });

    it('says so when it did not arrive, and offers to reload', () => {
      env.view.render(baseState({ mode: 'stories', packs: { learn: 'failed' } }));
      expect(env.root.querySelector('[role="alert"]')?.textContent).toContain('did not load');
      env.click('[data-action="reload"]');
      expect(env.callbacks.onReload).toHaveBeenCalled();
    });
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

  it('warns when AWS is replacing an exam or closing a service', () => {
    const status = { label: 'In beta', note: 'The old one ends soon.', url: 'https://example.com/notice' };
    const root = document.createElement('div');
    const changed = {
      ...ctx,
      exams: ctx.exams.map((exam) => (exam.id === 'saa' ? { ...exam, status } : exam)),
      services: {
        ...ctx.services,
        s3: {
          ...ctx.services.s3,
          notices: [{ closed: '2026-07-30', instead: 'Something newer', url: status.url, checked: '2026-12-27' }],
        },
        ddb: {
          ...ctx.services.ddb,
          notices: [{ what: 'Streams', ends: '2027-03-31', url: status.url, checked: '2026-12-27' }],
        },
      },
    };
    const view = createPanelView(root, changed, env.callbacks);
    view.render(baseState({ exam: 'saa' }));
    expect(root.querySelector('.callout--warning')?.textContent).toContain('In beta');
    view.render(baseState({ selected: 's3' }));
    expect(root.querySelector<HTMLAnchorElement>('.callout--warning a')?.href).toBe('https://example.com/notice');
    expect(root.textContent).toContain('Closed to new customers since July 30, 2026');
    expect(root.textContent).toContain('AWS recommends Something newer');
    expect(root.textContent).toContain('checked December 27, 2026');
    view.render(baseState({ selected: 'ddb' }));
    expect(root.querySelector('.notices')?.textContent).toContain('Streams: ');
    view.render(baseState({ exam: 'clf' }));
    expect(root.querySelector('.callout--warning')).toBeNull();
    // DynamoDB is not on the CLF list here, so its closure is not listed for that exam.
    expect(root.querySelector('.closing')).toBeNull();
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
    expect(env.root.textContent).toContain('A shop uses Lambda');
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
    const evil = {
      ...ctx,
      services: { ...ctx.services, x: { ...ctx.services.s3, name: '<img src=x onerror=alert(1)>' } },
      pages: { ...ctx.pages, x: ctx.pages.s3 },
    };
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

  describe('keyboard focus', () => {
    const press = (selector: string) => env.root.querySelector<HTMLElement>(selector)!.focus();

    it('moves to the heading of what was just opened', () => {
      env.view.render(baseState({ mode: 'stories' }));
      press('[data-tour="api"]');
      env.view.render(baseState({ tour: { id: 'api', step: 0 } }));
      expect(document.activeElement).toBe(env.root.querySelector('.panel-title'));
    });

    it('stays on the story step that was pressed', () => {
      env.view.render(baseState({ tour: { id: 'api', step: 0 } }));
      press('[data-step="2"]');
      env.view.render(baseState({ tour: { id: 'api', step: 2 } }));
      expect(document.activeElement).toBe(env.root.querySelector('[data-step="2"]'));
    });

    it('goes to "Next question" after an answer, and to the next prompt after that', () => {
      const quiz: Quiz = createQuiz([0, 1]);
      env.view.render(baseState({ mode: 'practice', quiz }));
      press('[data-action="reveal"]');
      env.view.render(baseState({ mode: 'practice', quiz: { ...quiz, picked: '', missed: [0] } }));
      expect(document.activeElement).toBe(env.root.querySelector('[data-action="next-question"]'));
      env.view.render(baseState({ mode: 'practice', quiz: { ...quiz, index: 1, missed: [0] } }));
      expect(document.activeElement).toBe(env.root.querySelector('.quiz-prompt'));
    });

    it('is left alone when it is outside the panel', () => {
      const outside = document.body.appendChild(document.createElement('button'));
      env.view.render(baseState());
      outside.focus();
      env.view.render(baseState({ selected: 'lambda' }));
      expect(document.activeElement).toBe(outside);
    });
  });
});
