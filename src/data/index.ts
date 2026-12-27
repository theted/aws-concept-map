/** What the map needs to open: tiles, relationships and exams. The rest is in library.ts. */
import type { Connection, Exam, Notice, ServiceMap } from '../types';
import connectionsData from './connections.json';
import examsData from './exams.json';
import noticesData from './notices.json';
import edge from './services/edge.json?part=tile';
import networking from './services/networking.json?part=tile';
import compute from './services/compute.json?part=tile';
import integration from './services/integration.json?part=tile';
import storage from './services/storage.json?part=tile';
import database from './services/database.json?part=tile';
import analytics from './services/analytics.json?part=tile';
import ai from './services/ai.json?part=tile';
import security from './services/security.json?part=tile';
import governance from './services/governance.json?part=tile';
import management from './services/management.json?part=tile';
import devtools from './services/devtools.json?part=tile';
import migration from './services/migration.json?part=tile';
import enduser from './services/enduser.json?part=tile';

const serviceNotices: Record<string, Notice[] | undefined> = noticesData.services;
const examNotices: Record<string, Notice[] | undefined> = noticesData.exams;

const tiles: ServiceMap = {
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

export const services: ServiceMap = Object.fromEntries(
  Object.entries(tiles).map(([id, tile]) => [id, serviceNotices[id] ? { ...tile, notices: serviceNotices[id] } : tile])
);
// JSON imports widen string unions to `string`; data tests guard the narrower types.
export const connections = connectionsData as Connection[];
export const exams = examsData.map((exam) => ({ ...exam, notices: examNotices[exam.id] })) as unknown as Exam[];
