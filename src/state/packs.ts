import { isMix } from '../data/comparisons';
import type { AppState, PackId, Packs } from '../types';
import type { AppContext } from './context';

/** Which content a view cannot do without. The map itself needs none of it. */

type View = Pick<AppState, 'selected' | 'tour' | 'comparison' | 'concept' | 'mode'>;

export const neededPacks = ({ selected, tour, comparison, concept, mode }: View, { concepts }: AppContext): PackId[] => {
  if (selected) return ['pages', 'learn'];
  if (tour) return ['learn'];
  if (comparison) return isMix(comparison) ? ['learn', 'pages', 'questions'] : ['learn'];
  if (concept) {
    // Its card says which theme holds the text.
    const card = concepts.find(({ id }) => id === concept);
    return card ? ['learn', card.theme] : ['learn'];
  }
  if (mode === 'explore') return [];
  return mode === 'practice' ? ['questions', 'learn'] : ['learn'];
};

export const missingPacks = (ids: readonly PackId[], packs: Packs): PackId[] => ids.filter((id) => packs[id] !== 'ready');

/** Whether a view can be drawn, is on its way, or did not arrive. */
export const viewStatus = (state: View & Pick<AppState, 'packs'>, ctx: AppContext): 'ready' | 'loading' | 'failed' => {
  const missing = missingPacks(neededPacks(state, ctx), state.packs);
  if (missing.length === 0) return 'ready';
  return missing.some((id) => state.packs[id] === 'failed') ? 'failed' : 'loading';
};
