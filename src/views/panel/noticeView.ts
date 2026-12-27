import { formatDay, noticeLabel, partNotices, wholeNotice } from '../../data/notices';
import type { AppContext } from '../../state/context';
import type { Exam, ExamId, Notice } from '../../types';
import { esc } from '../../utils/dom';
import { section, serviceLink } from './fragments';

/** Everything the panel says about services and features that AWS is closing. */

const sourceLink = (url: string, label: string): string =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;

const sourceLine = ({ url, sources = [], checked }: Notice): string => {
  const extra = sources.map((source) =>
    sourceLink(source, source.includes('/whats-new/') ? 'AWS announcement' : 'AWS page')
  );
  return `<span class="notice-source">${[sourceLink(url, 'AWS notice'), ...extra].join(', ')},
    checked ${esc(formatDay(checked))}</span>`;
};

const insteadLine = ({ instead }: Notice): string =>
  `<span>${instead ? `AWS recommends ${esc(instead)}.` : 'See the AWS notice for options.'}</span>`;

export const noticeBody = (notice: Notice): string => `
  <strong>${notice.what ? `${esc(notice.what)}: ` : ''}${esc(noticeLabel(notice))}.</strong>
  ${insteadLine(notice)} ${sourceLine(notice)}`;

/** Above the description: the whole service is closing, so nothing below should be read without it. */
export const serviceWarning = (id: string, { services }: AppContext): string => {
  const notice = wholeNotice(services[id]);
  return notice ? `<p class="callout callout--warning">${noticeBody(notice)}</p>` : '';
};

const noticeList = (notices: readonly Notice[]): string =>
  `<ul class="notices">${notices.map((notice) => `<li>${noticeBody(notice)}</li>`).join('')}</ul>`;

export const partsSection = (id: string, { services }: AppContext): string => {
  const parts = partNotices(services[id]);
  return parts.length ? section('Closed or ending parts', noticeList(parts)) : '';
};

const serviceEntry = (id: string, ctx: AppContext): string => {
  const lines = (ctx.services[id].notices ?? [])
    .map((notice) => `<li>${notice.what ? `${esc(notice.what)}: ` : ''}${esc(noticeLabel(notice))}</li>`)
    .join('');
  return `<li>${serviceLink(id, ctx)}<ul class="closing-lines">${lines}</ul></li>`;
};

/** One list of every closure that matters for the chosen exam, or for the whole map. */
export const closuresSection = (exam: Exam | undefined, ctx: AppContext): string => {
  const ids = Object.keys(ctx.services).filter(
    (id) => ctx.services[id].notices?.length && (!exam || exam.services.includes(id))
  );
  const gone = exam?.notices ?? [];
  if (ids.length === 0 && gone.length === 0) return '';
  const elsewhere = gone.length
    ? `<p class="prose">The exam guide also names these, which have no tile here:</p>${noticeList(gone)}`
    : '';
  return section(
    'What AWS is closing',
    `<p class="prose">Exams can still ask about these. Learn what each one did, and what replaces it.</p>
     <details class="closures" id="closures-${(exam?.id ?? 'all') satisfies ExamId | 'all'}">
       <summary>${ids.length} services here are affected</summary>
       <ul class="closing">${ids.map((id) => serviceEntry(id, ctx)).join('')}</ul>
     </details>
     ${elsewhere}`
  );
};
