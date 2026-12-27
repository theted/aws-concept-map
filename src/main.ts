import './styles/index.css';

import { DOCKED_PANEL_MIN_WIDTH, IDLE_FALLBACK_MS, QUIZ_LENGTH, SEARCH_SHORTCUT } from './config/constants';
import * as content from './data';
import { findComparison } from './data/comparisons';
import { createLibrary } from './data/library';
import { searchServices } from './data/search';
import { currentStepService } from './data/tours';
import * as actions from './state/actions';
import { addContent, createContext } from './state/context';
import { loadMixups, saveMixups } from './state/mixups';
import { deriveMapView } from './state/derive';
import { missingPacks, neededPacks } from './state/packs';
import { activeQuestion, firstOfCategory, questionPool, shuffle } from './state/quiz';
import { connectRouter } from './state/router';
import { isFolded, tripStops } from './state/trip';
import { createStore } from './state/store';
import { applyTheme, initialTheme } from './state/theme';
import { parseTripEnds } from './state/url';
import type { AppState, Mode, PackId } from './types';
import { isTypingTarget, qs } from './utils/dom';
import { createHeaderView } from './views/header';
import { createLegendView } from './views/legend';
import { createMapView } from './views/map/mapView';
import { createPanelView, panelMode } from './views/panel/panelView';
import { createSearchView } from './views/search';
import { createToolbarView } from './views/toolbar';

const ctx = createContext(content);

const isDocked = (): boolean => window.matchMedia(`(min-width: ${DOCKED_PANEL_MIN_WIDTH}px)`).matches;

const store = createStore<AppState>({
  mode: 'explore',
  grouping: 'architecture',
  exam: null,
  selected: null,
  hovered: null,
  focusedEdge: null,
  query: '',
  tour: null,
  comparison: null,
  concept: null,
  trip: null,
  // A phone shows too little of the map for lines across it to make sense.
  wholeMap: isDocked(),
  quiz: null,
  mixups: loadMixups(),
  hiddenTypes: [],
  showAllEdges: false,
  guideOpen: false,
  packs: {},
  theme: initialTheme(),
});

const setPack = (id: PackId, status: 'ready' | 'failed'): void =>
  store.set(({ packs }) => ({ packs: { ...packs, [id]: status } }));

const library = createLibrary({
  onReady: (id, content) => {
    addContent(ctx, content);
    setPack(id, 'ready');
  },
  onFailed: (id) => setPack(id, 'failed'),
});

/** Asks once per view: after a failure the panel offers to reload the page instead. */
const loadFor = (state: AppState): void =>
  library.need(missingPacks(neededPacks(state, ctx), state.packs).filter((id) => state.packs[id] !== 'failed'));

/** The tile to keep in view: the open service, story step, first service of a comparison, concept or trip, or revealed quiz answer. */
const anchorTile = (state: AppState): string | null => {
  if (state.selected) return state.selected;
  if (state.tour) return currentStepService(ctx.tours, state.tour);
  const group = findComparison(ctx, state.comparison) ?? ctx.concepts.find(({ id }) => id === state.concept);
  if (group) return group.services[0].service;
  // While an end is missing the user looks for a tile, so the map stays where they put it.
  if (state.trip) return state.trip.from && state.trip.to ? tripStops(state, ctx)[0] : null;
  const question = activeQuestion(state, ctx);
  if (!question) return null;
  if (state.quiz?.picked !== null) return question.service;
  return state.quiz.hint ? firstOfCategory(ctx, state.exam, question.service) : null;
};

/** On small screens the panel covers the lower part of the map, so bring the tile to the top. */
const revealAnchor = (): void => {
  const state = store.get();
  if (isFolded(state, ctx)) return map.revealStart();
  const anchor = anchorTile(state);
  if (anchor) map.reveal(anchor, isDocked() ? 'nearest' : 'start');
};

const startRound = (): void => {
  const pool = shuffle(questionPool(ctx, store.get().exam));
  store.set(actions.startQuiz(pool.slice(0, QUIZ_LENGTH)));
};

/** On small screens the panel is a sheet, so pressing its open tab again closes it. */
const switchMode = (mode: Mode): void => {
  const state = store.get();
  const isShowing = state.mode === mode && state.guideOpen && panelMode(state) === 'browse';
  store.set(isShowing && !isDocked() ? { guideOpen: false } : actions.setMode(mode));
};

const search = createSearchView(qs(document, '.search'), ctx.services, {
  onOpen: () => library.need(missingPacks(['pages'], store.get().packs)),
  onQuery: (query) => store.set({ query }),
  onPick: (id) => {
    store.set((state) => ({ ...actions.pickService(id)(state), query: '' }));
    // The search field gives up focus, so hand it to the tile that was asked for.
    map.focus(id);
  },
});

const header = createHeaderView(qs(document, '.app-header'), {
  onMode: switchMode,
  onToggleTheme: () => store.set(({ theme }) => ({ theme: theme === 'dark' ? 'light' : 'dark' })),
});

const toolbar = createToolbarView(qs(document, '.map-toolbar'), ctx.exams, {
  onGrouping: (id) => store.set(actions.setGrouping(id)),
  onExam: (id) => store.set(actions.setExam(id)),
});

const legend = createLegendView(qs(document, '.legend-bar'), {
  onToggleType: (type) => store.set(actions.toggleRelationType(type)),
  onToggleAll: () => store.set(({ showAllEdges }) => ({ showAllEdges: !showAllEdges })),
});

const map = createMapView(qs(document, '#map-root'), ctx, {
  onActivate: (id) => store.set(actions.activateTile(ctx, id)),
  onHover: (hovered) => store.set({ hovered }),
  onRegrouped: () => revealAnchor(),
});

const panel = createPanelView(qs(document, '#panel'), ctx, {
  onSelect: (id) => store.set(actions.selectService(id)),
  onTour: (id, step) => store.set(actions.startTour(id, step)),
  onComparison: (id) => store.set(actions.openComparison(id)),
  onConcept: (id) => store.set(actions.openConcept(id)),
  onTrip: (ends) => store.set(actions.openTrip(parseTripEnds(ends))),
  onWay: (way) => store.set(actions.chooseWay(way)),
  onWholeMap: () => store.set(actions.toggleWholeMap),
  onAllTypes: () => store.set(actions.showAllTypes),
  onExam: (id) => store.set(actions.setExam(id)),
  onStep: (step) => store.set(actions.goToStep(ctx.tours, step)),
  onNext: () => store.set(actions.stepBy(ctx.tours, 1)),
  onPrev: () => store.set(actions.stepBy(ctx.tours, -1)),
  onClose: () => store.set(actions.closeTop),
  onConcepts: () => store.set(actions.setMode('concepts')),
  onPractice: () => store.set(actions.setMode('practice')),
  onForgetMixups: () => store.set(actions.forgetMixups),
  onStartQuiz: startRound,
  onHint: () => store.set(actions.showHint),
  onReveal: () => store.set(actions.answerQuiz(ctx, '')),
  onNextQuestion: () => store.set(actions.advanceQuiz),
  onFocusEdge: (focusedEdge) => store.set({ focusedEdge }),
  onReload: () => window.location.reload(),
});

const render = (state: AppState, prev?: AppState): void => {
  map.render(deriveMapView(state, ctx));
  panel.render(state);
  header.render(state);
  search.render(state.query, searchServices(ctx.services, ctx.pages, state.query), state.packs.pages !== undefined);
  toolbar.render(state);
  legend.render(state);
  document.body.classList.toggle('panel-open', panelMode(state) !== 'browse' || state.guideOpen);

  if (state.theme !== prev?.theme) applyTheme(state.theme, !!prev);
  if (prev && state.mixups !== prev.mixups) saveMixups(state.mixups);
  loadFor(state);

  if (anchorTile(state) !== (prev && anchorTile(prev))) revealAnchor();
};

document.addEventListener('keydown', (event) => {
  if (isTypingTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
  const { tour, selected } = store.get();

  if (event.key === SEARCH_SHORTCUT) {
    event.preventDefault();
    search.focus();
  } else if (event.key === 'Escape') {
    store.set(actions.closeTop);
  } else if (tour && !selected && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    event.preventDefault();
    store.set(actions.stepBy(ctx.tours, event.key === 'ArrowRight' ? 1 : -1));
  }
});

store.subscribe(render);
connectRouter(store, ctx);
render(store.get());

// Tile sizes change once the web font arrives: re-measure edge anchors, and find a linked tile again.
document.fonts?.ready.then(() => {
  map.relayout();
  revealAnchor();
});

/** Fetches the rest while nobody waits, so later clicks are instant and the map keeps working offline. */
const loadRestWhenIdle = (): void => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return;
  // Safari has no requestIdleCallback.
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => library.loadRest());
  else setTimeout(library.loadRest, IDLE_FALLBACK_MS);
};

if (document.readyState === 'complete') loadRestWhenIdle();
else window.addEventListener('load', loadRestWhenIdle, { once: true });
