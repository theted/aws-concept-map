import { MAX_SEARCH_RESULTS } from '../config/constants';
import type { ServiceMap } from '../types';
import { closestWithData, esc, qs } from '../utils/dom';
import { MARK_WORDS, markOf } from '../data/notices';
import { icon } from './icon';

export interface SearchCallbacks {
  /** The field is about to be used, so the pages it looks through are worth loading */
  onOpen: () => void;
  onQuery: (query: string) => void;
  onPick: (id: string) => void;
}

export interface SearchView {
  /** `complete` is false while only names can match, because the pages are still on their way */
  render: (query: string, matches: readonly string[], complete: boolean) => void;
  focus: () => void;
}

const optionId = (id: string): string => `result-${id}`;

/** Search box with a result list. The map fades non-matches at the same time (see derive.ts). */
export const createSearchView = (root: HTMLElement, services: ServiceMap, callbacks: SearchCallbacks): SearchView => {
  const input = qs<HTMLInputElement>(root, '#search');
  const popup = qs(root, '.search-results');
  const list = qs(root, '#search-results');
  const status = qs(root, '.search-status');
  let results: readonly string[] = [];
  let active = 0;
  let isOpen = false;
  let renderedKey = '';
  let renderedQuery = '';

  const optionHtml = (id: string, index: number): string => {
    const { name, tagline } = services[id];
    const mark = markOf(services[id]);
    const word = mark && MARK_WORDS[mark];
    return `
    <li role="option" class="result" id="${optionId(id)}" data-result="${esc(id)}" aria-selected="${index === active}">
      ${icon(id)}<span class="result-name">${esc(name)}</span><span class="result-tag">${esc(tagline)}${word ? `<span class="result-mark">${word}</span>` : ''}</span>
    </li>`;
  };

  const draw = (): void => {
    list.innerHTML = isOpen ? results.map(optionHtml).join('') : '';
    popup.hidden = !isOpen;
    input.setAttribute('aria-expanded', String(isOpen));
    if (isOpen && results[active]) input.setAttribute('aria-activedescendant', optionId(results[active]));
    else input.removeAttribute('aria-activedescendant');
  };

  const setOpen = (open: boolean): void => {
    isOpen = open && input.value.trim() !== '';
    draw();
  };

  const move = (delta: number): void => {
    if (!results.length) return;
    active = (active + delta + results.length) % results.length;
    draw();
  };

  const pick = (id: string | undefined): void => {
    if (!id) return;
    input.blur();
    callbacks.onPick(id);
  };

  const clear = (): void => {
    if (input.value) callbacks.onQuery('');
    else input.blur();
  };

  const keys: Record<string, () => void> = {
    ArrowDown: () => move(1),
    ArrowUp: () => move(-1),
    Enter: () => pick(results[active]),
    Escape: clear,
  };

  input.addEventListener('input', () => callbacks.onQuery(input.value));
  input.addEventListener('focus', () => {
    callbacks.onOpen();
    setOpen(true);
  });
  input.addEventListener('blur', () => setOpen(false));
  input.addEventListener('keydown', (event) => {
    const handle = keys[event.key];
    if (!handle) return;
    event.preventDefault();
    event.stopPropagation();
    handle();
  });
  // Keeps focus in the field, so its blur does not close the list before the click lands.
  popup.addEventListener('pointerdown', (event) => event.preventDefault());
  popup.addEventListener('click', (event) => pick(closestWithData(event.target, 'result')?.dataset.result));

  const statusText = (count: number, more: number, complete: boolean): string => {
    if (count === 0) return complete ? 'No service matches. Try fewer words.' : 'Searching…';
    return more > 0 ? `${more} more on the map` : '';
  };

  const render = (query: string, matches: readonly string[], complete: boolean): void => {
    if (input.value !== query) input.value = query;
    const key = `${query}|${matches.join()}|${complete}`;
    if (key === renderedKey) return;
    renderedKey = key;
    const chosen = results[active];
    results = matches.slice(0, MAX_SEARCH_RESULTS);
    // More results may arrive for the same words; keep the one the reader had moved to.
    active = query === renderedQuery ? Math.max(results.indexOf(chosen), 0) : 0;
    renderedQuery = query;
    status.textContent = statusText(matches.length, matches.length - results.length, complete);
    setOpen(document.activeElement === input);
  };

  const focus = (): void => {
    input.focus();
    input.select();
  };

  return { render, focus };
};
