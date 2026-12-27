/** Concept pages and the figures they are drawn with. */
import type { ExamId } from './types';

export type ConceptTheme =
  | 'cloud'
  | 'security'
  | 'network'
  | 'resilience'
  | 'data'
  | 'pipelines'
  | 'cost'
  | 'delivery'
  | 'ml'
  | 'mlops'
  | 'genai';

interface FigureBase {
  caption: string;
}

/** Steps in order. `loop` says why the last one leads back to the first. */
export interface FlowFigure extends FigureBase {
  kind: 'flow';
  steps: { label: string; note?: string; service?: string }[];
  loop?: string;
}

/** Options along one measure, drawn as bars. Levels only matter relative to each other. */
export interface ScaleFigure extends FigureBase {
  kind: 'scale';
  measure: string;
  steps: { label: string; note: string; level: number }[];
}

/** Boxes inside boxes, outermost first. `frame` borrows the look of that group in AWS diagrams. */
export interface NestFigure extends FigureBase {
  kind: 'nest';
  layers: { label: string; note?: string; frame?: 'region' | 'vpc' | 'zone' }[];
}

export interface SplitFigure extends FigureBase {
  kind: 'split';
  sides: { title: string; items: string[] }[];
}

/** A small table. Cells whose text is in `mark` stand out. */
export interface GridFigure extends FigureBase {
  kind: 'grid';
  columns: string[];
  rows: { label: string; cells: string[] }[];
  mark?: string[];
}

export type Figure = FlowFigure | ScaleFigure | NestFigure | SplitFigure | GridFigure;

/** A short piece of code or configuration that shows the idea in practice. */
export interface Snippet {
  caption: string;
  language: string;
  code: string;
}

/** An idea that exams test apart from any one service, such as RAG or recovery objectives: enough to list it. */
export interface ConceptCard {
  id: string;
  theme: ConceptTheme;
  /** Task statements it covers in each exam guide, main one first. "2.1" belongs to the second domain. */
  tasks: Partial<Record<ExamId, string[]>>;
  title: string;
  summary: string;
  /** Tiles where the idea shows up in AWS, most important first */
  services: { service: string }[];
}

export interface ConceptBody {
  figure: Figure;
  /** The idea applied to one situation, with numbers where they help */
  example: { situation: string; solution: string };
  snippet?: Snippet;
  terms: { term: string; meaning: string }[];
  /** The tiles of its card, and what each one does for the idea */
  services: { service: string; role: string }[];
  /** Questions to answer in your head before opening the answer */
  checks: { question: string; answer: string }[];
  remember: string;
}

/** Both parts together. The body lists the same tiles, with their roles. */
export type Concept = Omit<ConceptCard, 'services'> & ConceptBody;
