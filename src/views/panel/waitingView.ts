import { MODES } from '../../config/facets';
import type { AppContext } from '../../state/context';
import type { AppState } from '../../types';
import { topbar } from './fragments';
import { serviceHead } from './serviceView';

/** Shown for as long as the texts of a view are on their way, or when they did not arrive. */

const head = (state: AppState, ctx: AppContext): string =>
  state.selected ? serviceHead(state.selected, state, ctx) : topbar(MODES[state.mode], 'Close');

export const loadingView = (state: AppState, ctx: AppContext): string => `
  <div class="panel-body" aria-busy="true">
    ${head(state, ctx)}
    <p class="panel-wait" role="status">Loading…</p>
  </div>`;

/**
 * Reloading is the one remedy that always works: browsers may remember a failed download, and after a new
 * version of the site the old files are gone. The address says what was open, so the reader lands here again.
 */
export const failedView = (state: AppState, ctx: AppContext): string => `
  <div class="panel-body">
    ${head(state, ctx)}
    <p class="callout callout--warning" role="alert">
      <strong>This part did not load.</strong> Check your connection, then reload the page. You come back to the same place.
    </p>
    <div class="button-row"><button type="button" class="btn btn--primary" data-action="reload">Reload the page</button></div>
  </div>`;
