import { MODES, MODE_IDS } from '../config/facets';
import type { AppState, Mode, ThemeName } from '../types';
import { closestWithData, qs } from '../utils/dom';

export interface HeaderCallbacks {
  onMode: (mode: Mode) => void;
  onToggleTheme: () => void;
}

export interface HeaderView {
  render: (state: AppState) => void;
}

const THEME_LABEL: Record<ThemeName, string> = {
  dark: 'Switch to light theme',
  light: 'Switch to dark theme',
};

export const createHeaderView = (root: HTMLElement, callbacks: HeaderCallbacks): HeaderView => {
  const nav = qs(root, '.modes');
  const themeBtn = qs<HTMLButtonElement>(root, '[data-action="theme"]');
  nav.innerHTML = MODE_IDS.map(
    (id) => `<button type="button" class="mode" data-mode="${id}" aria-controls="panel">${MODES[id]}</button>`
  ).join('');
  const buttons = [...nav.querySelectorAll<HTMLButtonElement>('.mode')];

  nav.addEventListener('click', (event) => {
    const mode = closestWithData(event.target, 'mode')?.dataset.mode as Mode | undefined;
    if (mode) callbacks.onMode(mode);
  });
  themeBtn.addEventListener('click', callbacks.onToggleTheme);

  const render = ({ mode, theme }: AppState): void => {
    buttons.forEach((button) => {
      if (button.dataset.mode === mode) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    themeBtn.setAttribute('aria-label', THEME_LABEL[theme]);
    themeBtn.title = THEME_LABEL[theme];
  };

  return { render };
};
