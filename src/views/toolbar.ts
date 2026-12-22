import { GROUPINGS, GROUPING_IDS } from '../config/groupings';
import type { AppState, Exam, ExamId, GroupingId } from '../types';
import { closestWithData, esc } from '../utils/dom';

export interface ToolbarCallbacks {
  onGrouping: (id: GroupingId) => void;
  onExam: (id: ExamId | null) => void;
}

export interface ToolbarView {
  render: (state: AppState) => void;
}

/** Stands for "no exam filter" in the markup, where null has no representation. */
const ALL_EXAMS = 'all';

const segment = (attr: string, value: string, label: string, title = ''): string =>
  `<button type="button" class="segment" data-${attr}="${esc(value)}" aria-pressed="false" ${title && `title="${esc(title)}"`}>${esc(label)}</button>`;

const control = (label: string, segments: string): string => `
  <div class="control" role="group" aria-label="${esc(label)}">
    <span class="control-label">${esc(label)}</span>
    <div class="segments">${segments}</div>
  </div>`;

/** The rows scroll sideways on phones. `scrollIntoView` would also scroll the map up to the toolbar. */
const showInRow = (button: HTMLElement): void => {
  const row = button.parentElement;
  if (!row) return;
  const [box, view] = [button.getBoundingClientRect(), row.getBoundingClientRect()];
  if (box.right > view.right) row.scrollLeft += box.right - view.right;
  else if (box.left < view.left) row.scrollLeft -= view.left - box.left;
};

/** Arranges and filters the map: what the zones mean, and which exam's services to keep. */
export const createToolbarView = (
  root: HTMLElement,
  exams: readonly Exam[],
  callbacks: ToolbarCallbacks
): ToolbarView => {
  root.innerHTML = `
    ${control('Group by', GROUPING_IDS.map((id) => segment('grouping', id, GROUPINGS[id].label)).join(''))}
    ${control(
      'Exam',
      segment('exam', ALL_EXAMS, 'All', 'All services') +
        exams.map(({ id, short, name, code }) => segment('exam', id, short, `${name} (${code})`)).join('')
    )}`;
  const segments = [...root.querySelectorAll<HTMLButtonElement>('.segment')];

  root.addEventListener('click', (event) => {
    const { grouping, exam } = closestWithData(event.target, 'grouping')?.dataset ?? closestWithData(event.target, 'exam')?.dataset ?? {};
    if (grouping) callbacks.onGrouping(grouping as GroupingId);
    if (exam) callbacks.onExam(exam === ALL_EXAMS ? null : (exam as ExamId));
  });

  const render = ({ grouping, exam }: AppState): void =>
    segments.forEach((button) => {
      const { dataset } = button;
      const pressed = dataset.grouping ? dataset.grouping === grouping : dataset.exam === (exam ?? ALL_EXAMS);
      if (button.getAttribute('aria-pressed') === String(pressed)) return;
      button.setAttribute('aria-pressed', String(pressed));
      if (pressed) showInRow(button);
    });

  return { render };
};
