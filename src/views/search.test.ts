import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fixtureServices } from '../test/fixtures';
import { createSearchView } from './search';

const MARKUP = `
  <input id="search" type="search">
  <div class="search-results" hidden><ul id="search-results"></ul><p class="search-status"></p></div>`;

const setup = () => {
  const root = document.createElement('div');
  root.innerHTML = MARKUP;
  document.body.replaceChildren(root);
  const callbacks = { onOpen: vi.fn(), onQuery: vi.fn(), onPick: vi.fn() };
  const view = createSearchView(root, fixtureServices, callbacks);
  const input = root.querySelector<HTMLInputElement>('#search')!;
  const press = (key: string) => input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  const popup = root.querySelector<HTMLElement>('.search-results')!;
  return { root, view, callbacks, input, press, popup };
};

describe('createSearchView', () => {
  let env: ReturnType<typeof setup>;
  beforeEach(() => {
    env = setup();
    env.view.focus();
    env.view.render('a', ['lambda', 'iam'], true);
  });

  it('lists matches while focused', () => {
    expect(env.popup.hidden).toBe(false);
    expect(env.root.querySelectorAll('.result')).toHaveLength(2);
  });

  it('picks the best match on Enter, or the one reached with arrows', () => {
    env.press('ArrowDown');
    env.press('Enter');
    expect(env.callbacks.onPick).toHaveBeenLastCalledWith('iam');
    env.view.focus();
    env.press('ArrowDown');
    env.press('Enter');
    expect(env.callbacks.onPick).toHaveBeenLastCalledWith('lambda');
  });

  it('says so when nothing matches, and Enter does nothing', () => {
    env.view.render('zzz', [], true);
    expect(env.root.querySelector('.search-status')?.textContent).toContain('No service matches');
    env.press('Enter');
    expect(env.callbacks.onPick).not.toHaveBeenCalled();
  });

  it('keeps searching while the pages are on their way, without losing the chosen result', () => {
    env.view.render('zzz', [], false);
    expect(env.root.querySelector('.search-status')?.textContent).toBe('Searching…');

    env.view.render('b', ['lambda', 'iam'], false);
    env.press('ArrowDown');
    env.view.render('b', ['s3', 'lambda', 'iam'], true);
    env.press('Enter');
    expect(env.callbacks.onPick).toHaveBeenCalledWith('iam');
  });

  it('clears the query on Escape', () => {
    env.press('Escape');
    expect(env.callbacks.onQuery).toHaveBeenCalledWith('');
  });
});
