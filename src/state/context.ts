import { createGraph, type Graph } from '../data/graph';
import type { Comparison, Concept, Connection, Exam, Question, ServiceMap, Tour } from '../types';

export interface Content {
  services: ServiceMap;
  connections: readonly Connection[];
  tours: readonly Tour[];
  comparisons: readonly Comparison[];
  concepts: readonly Concept[];
  exams: readonly Exam[];
  questions: readonly Question[];
}

/** Static data plus derived lookups, shared by every view. */
export interface AppContext extends Content {
  graph: Graph;
}

export const createContext = (content: Content): AppContext => ({
  ...content,
  graph: createGraph(content.connections),
});
