import type { AppContext } from '../../state/context';
import type { MapViewModel } from '../../state/derive';
import type { TileStatus } from '../../state/scenes';
import { closestWithData, prefersReducedMotion, qs } from '../../utils/dom';
import { createArrange } from './arrange';
import { createEdgesView } from './edgesView';
import { mapHtml, tileHtml } from './mapTemplate';

export interface MapCallbacks {
  onActivate: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Tiles have come to rest in a new arrangement */
  onRegrouped: () => void;
}

export interface MapView {
  render: (model: MapViewModel) => void;
  reveal: (id: string, block: ScrollLogicalPosition) => void;
  /** Scrolls to the start of the map, for when it is small enough to see whole */
  revealStart: () => void;
  relayout: () => void;
  /** Moves keyboard focus to a tile, without scrolling to it */
  focus: (id: string) => void;
}

const applyStatus = (tile: HTMLElement, status: TileStatus): void => {
  tile.classList.toggle('is-selected', status.selected);
  tile.classList.toggle('is-preview', status.preview);
  tile.classList.toggle('is-related', !!status.relation);
  tile.classList.toggle('is-dimmed', status.dimmed);
  tile.classList.toggle('is-filtered', status.filtered);
  tile.classList.toggle('has-step', status.step !== null);
  tile.setAttribute('aria-pressed', String(status.selected));
  if (status.relation) tile.dataset.relation = status.relation;
  else delete tile.dataset.relation;
  if (status.verdict) tile.dataset.verdict = status.verdict;
  else delete tile.dataset.verdict;

  const badge = tile.querySelector('.tile-step');
  if (badge) badge.textContent = status.step === null ? '' : String(status.step);
};

const createTiles = ({ services }: AppContext): HTMLElement[] => {
  const template = document.createElement('ul');
  template.innerHTML = Object.keys(services).map((id) => tileHtml(id, services)).join('');
  return [...template.querySelectorAll<HTMLElement>('.tile')];
};

export const createMapView = (root: HTMLElement, ctx: AppContext, callbacks: MapCallbacks): MapView => {
  root.innerHTML = mapHtml();
  const container = qs(root, '.map');
  const tiles = new Map(createTiles(ctx).map((tile) => [tile.dataset.id ?? '', tile]));
  const slots = new Map([...tiles].map(([id, tile]) => [id, tile.parentElement as HTMLElement]));
  const edges = createEdgesView(container, tiles);
  const arrange = createArrange(qs(container, '.frames'), slots, {
    onStart: () => container.classList.add('is-moving'),
    onSettled: () => {
      const moved = container.classList.contains('is-moving');
      container.classList.remove('is-moving');
      edges.relayout();
      if (moved) callbacks.onRegrouped();
    },
  });

  const tileId = (event: Event): string | null => closestWithData(event.target, 'id')?.dataset.id ?? null;

  container.addEventListener('click', (event) => {
    const id = tileId(event);
    if (id) callbacks.onActivate(id);
  });
  // Touch "hover" would fire right before a tap and flash the preview, so only mice preview.
  container.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'mouse') callbacks.onHover(tileId(event));
  });
  container.addEventListener('pointerleave', () => callbacks.onHover(null));
  container.addEventListener('focusin', (event) => callbacks.onHover(tileId(event)));
  container.addEventListener('focusout', (event) => {
    if (!container.contains(event.relatedTarget as Node | null)) callbacks.onHover(null);
  });

  const render = (model: MapViewModel): void => {
    container.classList.toggle('is-folded', model.folded);
    container.classList.toggle('has-spotlight', model.edges.some(({ emphasis }) => emphasis === 'focus'));
    arrange(model);
    model.tiles.forEach((status, id) => {
      const tile = tiles.get(id);
      if (tile) applyStatus(tile, status);
    });
    edges.update(model.edges);
  };

  const scrollTo = (el: HTMLElement | undefined, block: ScrollLogicalPosition): void =>
    el?.scrollIntoView({ block, inline: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

  const reveal = (id: string, block: ScrollLogicalPosition): void => scrollTo(tiles.get(id), block);

  const revealStart = (): void => scrollTo(container, 'start');

  const focus = (id: string): void => tiles.get(id)?.focus({ preventScroll: true });

  return { render, reveal, revealStart, relayout: edges.relayout, focus };
};
