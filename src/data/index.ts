import type { Comparison, Concept, ConceptTheme, Connection, Exam, Question, ServiceMap, Tour } from '../types';
import comparisonsData from './comparisons.json';
import cloudConcepts from './concepts/cloud.json';
import costConcepts from './concepts/cost.json';
import dataConcepts from './concepts/data.json';
import deliveryConcepts from './concepts/delivery.json';
import genaiConcepts from './concepts/genai.json';
import mlConcepts from './concepts/ml.json';
import mlopsConcepts from './concepts/mlops.json';
import networkConcepts from './concepts/network.json';
import pipelinesConcepts from './concepts/pipelines.json';
import resilienceConcepts from './concepts/resilience.json';
import securityConcepts from './concepts/security.json';
import connectionsData from './connections.json';
import examsData from './exams.json';
import noticesData from './notices.json';
import questionsData from './questions.json';
import toursData from './tours.json';
import ai from './services/ai.json';
import analytics from './services/analytics.json';
import compute from './services/compute.json';
import database from './services/database.json';
import devtools from './services/devtools.json';
import edge from './services/edge.json';
import enduser from './services/enduser.json';
import governance from './services/governance.json';
import integration from './services/integration.json';
import management from './services/management.json';
import migration from './services/migration.json';
import networking from './services/networking.json';
import security from './services/security.json';
import storage from './services/storage.json';

/** Themes in learning order; each has a file of its own. */
const conceptsByTheme: Record<ConceptTheme, readonly object[]> = {
  cloud: cloudConcepts,
  security: securityConcepts,
  network: networkConcepts,
  resilience: resilienceConcepts,
  data: dataConcepts,
  pipelines: pipelinesConcepts,
  cost: costConcepts,
  delivery: deliveryConcepts,
  ml: mlConcepts,
  mlops: mlopsConcepts,
  genai: genaiConcepts,
};

const noticesById: Record<string, readonly object[] | undefined> = noticesData.services;
const examNotices: Record<string, readonly object[] | undefined> = noticesData.exams;

const allServices = {
  ...edge,
  ...networking,
  ...compute,
  ...integration,
  ...storage,
  ...database,
  ...analytics,
  ...ai,
  ...security,
  ...governance,
  ...management,
  ...devtools,
  ...migration,
  ...enduser,
};

// JSON imports widen string unions to `string`; data tests guard the narrower types.
export const services = Object.fromEntries(
  Object.entries(allServices).map(([id, service]) => [
    id,
    noticesById[id] ? { ...service, notices: noticesById[id] } : service,
  ])
) as unknown as ServiceMap;
export const connections = connectionsData as Connection[];
export const tours = toursData as Tour[];
export const comparisons = comparisonsData as Comparison[];
export const concepts = Object.entries(conceptsByTheme).flatMap(([theme, list]) =>
  list.map((concept) => ({ ...concept, theme }) as Concept)
);
export const exams = examsData.map((exam) => ({ ...exam, notices: examNotices[exam.id] })) as unknown as Exam[];
export const questions = questionsData as Question[];
