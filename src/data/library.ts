import type { Content } from '../state/context';
import type { ConceptBody, ConceptTheme, PackId, Question } from '../types';

/** Content that arrives after the map. Each pack is a file of its own in the build. */

type Load = () => Promise<Partial<Content>>;

const themeFiles = import.meta.glob<Record<string, ConceptBody>>('./concepts/*.json', { query: '?part=body', import: 'default' });

const themeLoaders = Object.fromEntries(
  Object.entries(themeFiles).map(([path, load]): [string, Load] => [
    path.replace(/^.*\/|\.json$/g, ''),
    async () => ({ conceptBodies: await load() }),
  ])
) as Record<ConceptTheme, Load>;

/** In the order they are worth having: a tile is the most likely thing to be opened next. */
const LOADERS: Record<PackId, Load> = {
  pages: async () => ({ pages: (await import('./packs/pages')).pages }),
  learn: async () => {
    const { tours, comparisons, concepts } = await import('./packs/learn');
    return { tours, comparisons, concepts };
  },
  questions: async () => ({ questions: (await import('./questions.json')).default as Question[] }),
  ...themeLoaders,
};

export const PACK_IDS = Object.keys(LOADERS) as PackId[];

export interface LibraryCallbacks {
  onReady: (id: PackId, content: Partial<Content>) => void;
  onFailed: (id: PackId) => void;
}

export interface Library {
  /** Loads what is not here yet, and reports a pack that does not arrive. */
  need: (ids: readonly PackId[]) => void;
  /** Loads the rest one by one, so that it never competes with what someone is waiting for. */
  loadRest: () => Promise<void>;
}

export const createLibrary = (
  { onReady, onFailed }: LibraryCallbacks,
  loaders: Partial<Record<PackId, Load>> = LOADERS
): Library => {
  const requests = new Map<PackId, Promise<boolean>>();

  /** Resolves to false when the pack did not arrive, so a later request may try again. */
  const request = (id: PackId): Promise<boolean> => {
    const running = requests.get(id);
    if (running) return running;
    const load = loaders[id];
    if (!load) return Promise.resolve(false);
    const started = load().then(
      (content) => {
        onReady(id, content);
        return true;
      },
      () => {
        requests.delete(id);
        return false;
      }
    );
    requests.set(id, started);
    return started;
  };

  const need = (ids: readonly PackId[]): void =>
    ids.forEach((id) => {
      request(id).then((arrived) => {
        if (!arrived) onFailed(id);
      });
    });

  const loadRest = async (): Promise<void> => {
    for (const id of Object.keys(loaders) as PackId[]) {
      // Nobody is waiting for these: if one fails, stop, and let the view that needs it ask again.
      if (!(await request(id))) return;
    }
  };

  return { need, loadRest };
};
