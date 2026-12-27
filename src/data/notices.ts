import type { Notice, Service } from '../types';

/**
 * What AWS is closing. Each notice in notices.json holds dates rather than a fixed label,
 * so "closes on" turns into "closed since" by itself once the day has passed.
 */

/** How a whole service (or only a part of it) is marked on the map. */
export type Mark = 'ended' | 'closed' | 'closing' | 'part';

export const today = (): string => new Date().toISOString().slice(0, 10);

export const formatDay = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

export const noticeLabel = ({ closed, ends }: Notice, now = today()): string => {
  if (ends && ends <= now) return `Shut down ${formatDay(ends)}`;
  const access = closed
    ? `${closed <= now ? 'Closed to new customers since' : 'Closes to new customers on'} ${formatDay(closed)}`
    : '';
  if (!ends) return access;
  return access ? `${access}, ends ${formatDay(ends)}` : `Ends ${formatDay(ends)}`;
};

export const wholeNotice = ({ notices }: Service): Notice | undefined => notices?.find(({ what }) => !what);

export const partNotices = ({ notices }: Service): Notice[] => notices?.filter(({ what }) => what) ?? [];

export const markOf = (service: Service, now = today()): Mark | null => {
  const whole = wholeNotice(service);
  if (!whole) return service.notices?.length ? 'part' : null;
  if (whole.ends && whole.ends <= now) return 'ended';
  return whole.closed && whole.closed <= now ? 'closed' : 'closing';
};

/** The word on the tile; a partial closure shows only a dot. */
export const MARK_WORDS: Record<Mark, string> = { ended: 'Gone', closed: 'Closed', closing: 'Ending', part: '' };
