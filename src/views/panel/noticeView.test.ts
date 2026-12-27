import { describe, expect, it } from 'vitest';
import { exams, services } from '../../data';
import type { Notice } from '../../types';
import { noticeBody } from './noticeView';

const notices: [string, Notice][] = [
  ...Object.entries(services).flatMap(([id, { notices = [] }]) => notices.map((n): [string, Notice] => [id, n])),
  ...exams.flatMap(({ id, notices = [] }) => notices.map((n): [string, Notice] => [id, n])),
];

describe('noticeBody', () => {
  it.each(notices)('%s links its source and says what to use instead', (_, notice) => {
    const element = document.createElement('div');
    element.innerHTML = noticeBody(notice);

    expect(element.querySelector('a')?.getAttribute('href')).toBe(notice.url);
    expect(element.textContent).toContain(
      notice.instead ? `AWS recommends ${notice.instead}.` : 'See the AWS notice for options.'
    );
  });
});
