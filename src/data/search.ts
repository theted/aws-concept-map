import type { PageMap, Service, ServiceMap, ServicePage } from '../types';

const normalize = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const haystack = (id: string, { name, fullName, tagline, notices = [] }: Service, page?: ServicePage): string =>
  normalize(
    [id, name, fullName, tagline, page?.summary ?? '', page?.pickWhen ?? '', ...notices.map(({ what }) => what ?? '')].join(' ')
  );

/**
 * The exam notes mention many features (Parameter Store, Guardrails) that are no tile of their own.
 * They are long and name other services, so only the exact phrase counts there, from the start of
 * a word, and never for a query that is simply the name of a service.
 */
const MIN_PHRASE_LENGTH = 3;
/** Below every match in the names and summaries. */
const NOTES_RANK = 5;

const notes = (page?: ServicePage): string =>
  page ? ` ${normalize([...page.keyPoints, page.extendedDescription].join(' . '))}` : '';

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
 * An empty query matches nothing (callers treat that as "no filter"). Until the pages have arrived,
 * only names and taglines can match.
 */
export const searchServices = (services: ServiceMap, pages: PageMap, query: string): string[] => {
  const needle = normalize(query);
  if (!needle) return [];
  const words = needle.split(' ');

  const isName = Object.entries(services).some(([id, { name }]) => id === needle || normalize(name) === needle);
  const searchNotes = !isName && needle.length >= MIN_PHRASE_LENGTH;

  return Object.entries(services)
    .flatMap(([id, service]) => {
      const text = haystack(id, service, pages[id]);
      if (words.every((word) => text.includes(word))) return [{ id, rank: score(id, service, needle) }];
      return searchNotes && notes(pages[id]).includes(` ${needle}`) ? [{ id, rank: NOTES_RANK }] : [];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ id }) => id);
};
