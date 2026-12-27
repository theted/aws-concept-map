import type { Service, ServiceMap } from '../types';

const normalize = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const haystack = (id: string, { name, fullName, tagline, summary, pickWhen, notices = [] }: Service): string =>
  normalize([id, name, fullName, tagline, summary, pickWhen, ...notices.map(({ what }) => what ?? '')].join(' '));

/** Name matches rank above matches in the full name or tagline, and those above body text. */
const score = (id: string, service: Service, needle: string): number => {
  const name = normalize(service.name);
  if (name === needle || id === needle) return 0;
  if (name.startsWith(needle)) return 1;
  if (name.includes(needle)) return 2;
  return normalize(`${service.fullName} ${service.tagline}`).includes(needle) ? 3 : 4;
};

/**
 * Returns ids of services matching every word of the query, best match first.
 * An empty query matches nothing (callers treat that as "no filter").
 */
export const searchServices = (services: ServiceMap, query: string): string[] => {
  const needle = normalize(query);
  if (!needle) return [];
  const words = needle.split(' ');

  return Object.entries(services)
    .filter(([id, service]) => {
      const text = haystack(id, service);
      return words.every((word) => text.includes(word));
    })
    .sort(([idA, a], [idB, b]) => score(idA, a, needle) - score(idB, b, needle))
    .map(([id]) => id);
};
