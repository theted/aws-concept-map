import { REGROUP_MS } from '../../config/constants';
import { GROUPINGS } from '../../config/groupings';
import type { MapViewModel } from '../../state/derive';
import { prefersReducedMotion } from '../../utils/dom';
import { framesHtml } from './mapTemplate';

export interface ArrangeHooks {
  /** Tiles are about to travel; anything anchored to them is stale */
  onStart: () => void;
  onSettled: () => void;
}

export type Arrange = (model: MapViewModel) => void;

type Rects = Map<string, DOMRect>;

const EASING = 'cubic-bezier(0.3, 0.7, 0.1, 1)';

/** On its own, a trip stands in the order of travel. In the whole map tiles never change places. */
const orderOf = ({ folded, tiles }: MapViewModel, id: string): string => String((folded && tiles.get(id)?.step) || '');

const layoutKey = (model: MapViewModel): string =>
  `${model.grouping}|${[...model.tiles.keys()].map((id) => (model.tiles.get(id)?.hidden ? id : orderOf(model, id))).join()}`;

/**
 * Puts tiles into the zones of the current grouping. Tiles keep their DOM nodes, so each one can
 * glide from its old place to its new one (FLIP) and the user sees where everything went.
 */
export const createArrange = (
  frames: HTMLElement,
  slots: ReadonlyMap<string, HTMLElement>,
  { onStart, onSettled }: ArrangeHooks
): Arrange => {
  let currentKey = '';
  let currentGrouping = '';
  let running: Animation[] = [];

  const measure = (): Rects =>
    new Map([...slots].filter(([, slot]) => slot.isConnected && !slot.hidden).map(([id, slot]) => [id, slot.getBoundingClientRect()]));

  const place = (model: MapViewModel): void => {
    const { grouping, zones, tiles } = model;
    if (grouping !== currentGrouping) {
      frames.innerHTML = framesHtml(GROUPINGS[grouping]);
      frames.dataset.layout = GROUPINGS[grouping].layout;
      currentGrouping = grouping;
    }
    const lists = new Map([...frames.querySelectorAll<HTMLElement>('[data-tiles]')].map((el) => [el.dataset.tiles, el]));
    slots.forEach((slot, id) => {
      slot.hidden = tiles.get(id)?.hidden ?? false;
      slot.style.order = orderOf(model, id);
      const list = lists.get(zones.get(id));
      if (slot.parentElement !== list) list?.append(slot);
    });
    frames.querySelectorAll<HTMLElement>('.zone').forEach((zone) => {
      zone.hidden = !zone.querySelector('.tile-slot:not([hidden])');
    });
  };

  const animate = (before: Rects): Animation[] =>
    [...measure()].flatMap(([id, to]) => {
      const from = before.get(id);
      const slot = slots.get(id);
      if (!slot) return [];
      if (!from) return [slot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REGROUP_MS, easing: 'ease-out' })];
      const [dx, dy] = [from.left - to.left, from.top - to.top];
      if (!dx && !dy) return [];
      return [
        slot.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration: REGROUP_MS,
          easing: EASING,
        }),
      ];
    });

  return (model) => {
    const key = layoutKey(model);
    if (key === currentKey) return;
    const isFirst = currentKey === '';
    currentKey = key;

    const canAnimate = !isFirst && !prefersReducedMotion() && typeof frames.animate === 'function';
    const before = canAnimate ? measure() : new Map();
    running.forEach((animation) => animation.cancel());
    place(model);
    if (!canAnimate) return onSettled();

    onStart();
    const batch = animate(before);
    running = batch;
    Promise.allSettled(batch.map(({ finished }) => finished)).then(() => {
      if (running === batch) onSettled();
    });
  };
};
