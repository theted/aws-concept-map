import type { PageMap } from '../../types';
import edge from '../services/edge.json?part=page';
import networking from '../services/networking.json?part=page';
import compute from '../services/compute.json?part=page';
import integration from '../services/integration.json?part=page';
import storage from '../services/storage.json?part=page';
import database from '../services/database.json?part=page';
import analytics from '../services/analytics.json?part=page';
import ai from '../services/ai.json?part=page';
import security from '../services/security.json?part=page';
import governance from '../services/governance.json?part=page';
import management from '../services/management.json?part=page';
import devtools from '../services/devtools.json?part=page';
import migration from '../services/migration.json?part=page';
import enduser from '../services/enduser.json?part=page';

/** The texts of every service page. */
export const pages: PageMap = {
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
