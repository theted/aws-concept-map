import { createGraph, type Graph } from '../data/graph';
import type {
  Comparison,
  ConceptBody,
  ConceptCard,
  Connection,
  Exam,
  PageMap,
  Question,
  ServiceMap,
  Tour,
} from '../types';

/** What the map opens with. */
export interface CoreContent {
  services: ServiceMap;
  connections: readonly Connection[];
  exams: readonly Exam[];
}

export interface Content extends CoreContent {
  pages: PageMap;
  tours: readonly Tour[];
  comparisons: readonly Comparison[];
  concepts: readonly ConceptCard[];
  conceptBodies: Readonly<Record<string, ConceptBody>>;
  questions: readonly Question[];
}

/**
 * Static data plus derived lookups, shared by every view. All but the core starts empty and fills up as
 * packs arrive; `AppState.packs` says which ones are here, and changes when one does.
 */
export interface AppContext extends Content {
  graph: Graph;
}

const NOT_LOADED = { pages: {}, tours: [], comparisons: [], concepts: [], conceptBodies: {}, questions: [] };

export const createContext = (content: CoreContent & Partial<Content>): AppContext => ({
  ...NOT_LOADED,
  ...content,
  graph: createGraph(content.connections),
});

/** The one place that changes the shared context: views hold on to it, so it cannot be replaced. */
export const addContent = (ctx: AppContext, { conceptBodies, ...content }: Partial<Content>): void => {
  Object.assign(ctx, content);
  // Themes arrive one at a time.
  if (conceptBodies) ctx.conceptBodies = { ...ctx.conceptBodies, ...conceptBodies };
};
