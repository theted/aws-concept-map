import { MIXUPS_STORAGE_KEY } from '../config/constants';
import type { Mixups } from '../types';

/**
 * Pairs of services the user has taken for one another in practice. A wrong pick counts the pair up;
 * answering either of the two correctly counts it down, so the list empties as it is learned.
 */

/** A dot never appears in a service id, and survives in a URL as it is. */
const SEPARATOR = '.';

export const pairKey = (a: string, b: string): string => [a, b].sort().join(SEPARATOR);
export const pairOf = (key: string): string[] => key.split(SEPARATOR);

export const recordAnswer = (mixups: Mixups, answer: string, picked: string): Mixups => {
  // Asking to see the answer says nothing about which two get confused.
  if (!picked) return mixups;
  if (picked !== answer) {
    const key = pairKey(answer, picked);
    return { ...mixups, [key]: (mixups[key] ?? 0) + 1 };
  }
  return Object.fromEntries(
    Object.entries(mixups)
      .map(([key, count]) => [key, pairOf(key).includes(answer) ? count - 1 : count] as const)
      .filter(([, count]) => count > 0)
  );
};

/** Most often confused first. */
export const topMixups = (mixups: Mixups, limit: number): [string, string][] =>
  Object.entries(mixups)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([key]) => pairOf(key) as [string, string]);

const isEntry = ([key, count]: [string, unknown]): boolean =>
  pairOf(key).length === 2 && Number.isInteger(count) && (count as number) > 0;

/** Storage can be blocked, full or hand-edited; none of that may stop the app. */
export const loadMixups = (): Mixups => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(MIXUPS_STORAGE_KEY) ?? '{}');
    if (typeof stored !== 'object' || stored === null) return {};
    return Object.fromEntries(Object.entries(stored).filter(isEntry)) as Mixups;
  } catch {
    return {};
  }
};

export const saveMixups = (mixups: Mixups): void => {
  try {
    localStorage.setItem(MIXUPS_STORAGE_KEY, JSON.stringify(mixups));
  } catch {
    /* the list then lasts for this visit only */
  }
};
