import { exams, services as tiles } from '../data';
import { PACK_IDS, createLibrary } from '../data/library';
import { addContent, createContext } from '../state/context';
import type { Concept, Service, ServicePage } from '../types';
import { connections } from '../data';

/** The real content, put back together from its parts. Tests of the content files read it here. */
export const content = createContext({ services: tiles, connections, exams });

const failed: string[] = [];
await createLibrary({
  onReady: (_, arrived) => addContent(content, arrived),
  onFailed: (id) => failed.push(id),
}).loadRest();

export const { tours, comparisons, questions } = content;

export const services: Record<string, Service & ServicePage> = Object.fromEntries(
  Object.entries(tiles).map(([id, tile]) => [id, { ...tile, ...content.pages[id] }])
);

export const concepts: Concept[] = content.concepts.map((card) => ({ ...card, ...content.conceptBodies[card.id] }));

export { PACK_IDS, connections, exams };
