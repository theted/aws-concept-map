import type { Comparison, ConceptCard, ConceptTheme, Tour } from '../../types';
import comparisonsData from '../comparisons.json';
import cloud from '../concepts/cloud.json?part=card';
import cost from '../concepts/cost.json?part=card';
import data from '../concepts/data.json?part=card';
import delivery from '../concepts/delivery.json?part=card';
import genai from '../concepts/genai.json?part=card';
import ml from '../concepts/ml.json?part=card';
import mlops from '../concepts/mlops.json?part=card';
import network from '../concepts/network.json?part=card';
import pipelines from '../concepts/pipelines.json?part=card';
import resilience from '../concepts/resilience.json?part=card';
import security from '../concepts/security.json?part=card';
import toursData from '../tours.json';

/** Themes in learning order; each has a file of its own. */
const cardsByTheme: Record<ConceptTheme, Omit<ConceptCard, 'theme'>[]> = {
  cloud,
  security,
  network,
  resilience,
  data,
  pipelines,
  cost,
  delivery,
  ml,
  mlops,
  genai,
};

/** Everything there is to browse: stories, comparisons and the cards of all concepts. */
export const tours = toursData as Tour[];
export const comparisons = comparisonsData as Comparison[];
export const concepts: ConceptCard[] = Object.entries(cardsByTheme).flatMap(([theme, cards]) =>
  cards.map((card) => ({ ...card, theme: theme as ConceptTheme }))
);
