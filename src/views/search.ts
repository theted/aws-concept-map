import { MAX_SEARCH_RESULTS } from '../config/constants';
import type { ServiceMap } from '../types';
import { closestWithData, esc, qs } from '../utils/dom';
import { MARK_WORDS, markOf } from '../data/notices';
import { icon } from './icon';

export interface SearchCallbacks {
  onQuery: (query: string) => void;
  onPick: (id: string) => void;
}

export interface SearchView {
  render: (query: string, matches: readonly string[]) => void;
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
  input.addEventListener('focus', () => setOpen(true));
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

  const render = (query: string, matches: readonly string[]): void => {
    if (input.value !== query) input.value = query;
    const key = `${query}|${matches.join()}`;
    if (key === renderedKey) return;
    renderedKey = key;
    results = matches.slice(0, MAX_SEARCH_RESULTS);
    active = 0;
    const more = matches.length - results.length;
    status.textContent = matches.length === 0 ? 'No service matches. Try fewer words.' : more > 0 ? `${more} more on the map` : '';
    setOpen(document.activeElement === input);
  };

  const focus = (): void => {
    input.focus();
    input.select();
  };

  return { render, focus };
};
