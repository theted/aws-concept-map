import { describe, expect, it } from 'vitest';
import { fixtureServices } from '../test/fixtures';
import { markOf, noticeLabel } from './notices';

const base = { instead: 'something else', url: 'https://example.com', checked: '2026-12-27' };
const NOW = '2026-12-27';

describe('noticeLabel', () => {
  it('says since when, or from when, new customers are turned away', () => {
    expect(noticeLabel({ ...base, closed: '2026-07-30' }, NOW)).toBe('Closed to new customers since July 30, 2026');
    expect(noticeLabel({ ...base, closed: '2027-01-15', ends: '2028-02-28' }, NOW)).toBe(
      'Closes to new customers on January 15, 2027, ends February 28, 2028'
    );
    expect(noticeLabel({ ...base, ends: '2027-06-30' }, NOW)).toBe('Ends June 30, 2027');
    expect(noticeLabel({ ...base, closed: '2025-11-07', ends: '2027-03-31' }, '2027-04-01')).toBe(
      'Shut down March 31, 2027'
    );
  });
});

describe('markOf', () => {
  const service = fixtureServices.lambda;

  it('separates a whole service from a part of one', () => {
    expect(markOf(service, NOW)).toBeNull();
    expect(markOf({ ...service, notices: [{ ...base, what: 'A feature', closed: '2026-07-30' }] }, NOW)).toBe('part');
    expect(markOf({ ...service, notices: [{ ...base, closed: '2026-07-30' }] }, NOW)).toBe('closed');
    expect(markOf({ ...service, notices: [{ ...base, closed: '2027-01-15' }] }, NOW)).toBe('closing');
    expect(markOf({ ...service, notices: [{ ...base, ends: '2026-10-07' }] }, NOW)).toBe('ended');
  });
});
