import type { Comparison, Connection, Exam, Question, ServiceMap, Tour } from '../types';
import comparisonsData from './comparisons.json';
import connectionsData from './connections.json';
import examsData from './exams.json';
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

// JSON imports widen string unions to `string`; data tests guard the narrower types.
export const services = {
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
} as unknown as ServiceMap;
export const connections = connectionsData as Connection[];
export const tours = toursData as Tour[];
export const comparisons = comparisonsData as Comparison[];
export const exams = examsData as Exam[];
export const questions = questionsData as Question[];
