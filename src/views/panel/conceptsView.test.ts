import { beforeEach, describe, expect, it } from 'vitest';
import { baseState } from '../../test/fixtures';
import { setupPanel } from '../../test/panel';

describe('concept pages in the panel', () => {
  let env: ReturnType<typeof setupPanel>;
  beforeEach(() => {
    env = setupPanel();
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

  it('shows a worked example, with code only when the concept has some', () => {
    env.view.render(baseState({ mode: 'concepts', concept: 'state' }));
    expect(env.root.querySelector('.solution')?.textContent).toBe('Keep it in a table');
    expect(env.root.querySelector('.snippet figcaption')?.textContent).toBe('Save a cart Python');
    // Code keeps its line breaks, and its angle brackets are text.
    expect(env.root.querySelector('.snippet code')?.textContent).toBe('if a < b:\n    save(cart)');
    expect(env.root.querySelector('.snippet pre')?.getAttribute('tabindex')).toBe('0');

    env.view.render(baseState({ mode: 'concepts', concept: 'access' }));
    expect(env.root.querySelector('.solution')?.textContent).toBe('Give it a role');
    expect(env.root.querySelector('.snippet')).toBeNull();
  });

  it('links a service to the concepts behind it', () => {
    env.view.render(baseState({ selected: 'iam' }));
    env.click('.chip[data-concept="access"]');
    expect(env.callbacks.onConcept).toHaveBeenCalledWith('access');
  });
});
