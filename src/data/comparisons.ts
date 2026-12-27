import { pairOf } from '../state/mixups';
import type { AppContext } from '../state/context';
import type { Comparison } from '../types';

/** `mix.a.b` names a comparison made on the spot from two services, so it can be linked to. */
const MIX_PREFIX = 'mix.';

export const mixId = (a: string, b: string): string => `${MIX_PREFIX}${a}.${b}`;

export const isMix = (id: string): boolean => id.startsWith(MIX_PREFIX);

const mixComparison = (id: string, { services, pages, questions }: AppContext): Comparison | undefined => {
  const pair = pairOf(id.slice(MIX_PREFIX.length));
  const [a, b] = pair;
  if (pair.length !== 2 || a === b || !pair.every((service) => Object.hasOwn(pages, service))) return undefined;
  return {
    id,
    title: `${services[a].name} or ${services[b].name}`,
    question: 'You have taken one for the other in practice. What tells them apart?',
    services: pair.map((service) => ({ service, trait: pages[service].pickWhen })),
    clues: questions.filter(({ service }) => pair.includes(service)).map(({ prompt, service }) => ({ clue: prompt, service })),
    takeaway: pair.map((service) => `${services[service].name}: ${services[service].tagline.toLowerCase()}.`).join(' '),
  };
};

/** A hand-written comparison, or one for a pair the user mixes up. */
export const findComparison = (ctx: AppContext, id: string | null): Comparison | undefined => {
  if (!id) return undefined;
  return isMix(id) ? mixComparison(id, ctx) : ctx.comparisons.find((c) => c.id === id);
};

/** The hand-written comparison that already covers both, if there is one. */
export const comparisonOfPair = ({ comparisons }: AppContext, a: string, b: string): Comparison | undefined =>
  comparisons.find(({ services }) => [a, b].every((id) => services.some(({ service }) => service === id)));
