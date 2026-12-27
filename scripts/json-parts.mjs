/**
 * Vite plugin. `import tiles from './edge.json?part=tile'` loads only what one view needs of a content
 * file. Each service and concept stays in one place for editing, while the map can open without
 * waiting for texts that nobody has asked for yet.
 */
const TILE_FIELDS = ['name', 'fullName', 'tagline', 'category', 'scope', 'management'];
const CARD_FIELDS = ['id', 'tasks', 'title', 'summary'];

const split = (entry, fields) => {
  const pairs = Object.entries(entry);
  return {
    picked: Object.fromEntries(pairs.filter(([key]) => fields.includes(key))),
    // Everything else, so a new field reaches the page without being listed here.
    rest: Object.fromEntries(pairs.filter(([key]) => !fields.includes(key))),
  };
};

const mapValues = (object, change) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, change(value)]));

const PARTS = {
  tile: (services) => mapValues(services, (service) => split(service, TILE_FIELDS).picked),
  page: (services) => mapValues(services, (service) => split(service, TILE_FIELDS).rest),
  card: (concepts) =>
    concepts.map((concept) => ({
      ...split(concept, CARD_FIELDS).picked,
      services: concept.services.map(({ service }) => ({ service })),
    })),
  body: (concepts) => Object.fromEntries(concepts.map((concept) => [concept.id, split(concept, CARD_FIELDS).rest])),
};

export const jsonParts = () => ({
  name: 'json-parts',
  // Before Vite's own JSON plugin, which turns the smaller JSON into a module.
  enforce: 'pre',
  transform: (code, id) => {
    const part = /\.json\?(?:.*&)?part=(\w+)/.exec(id)?.[1];
    if (!part) return null;
    if (!PARTS[part]) throw new Error(`Unknown part "${part}" in ${id}`);
    return { code: JSON.stringify(PARTS[part](JSON.parse(code))), map: null };
  },
});
