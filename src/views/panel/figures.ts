import type { Figure, FlowFigure, GridFigure, NestFigure, ScaleFigure, SplitFigure } from '../../types';
import { esc } from '../../utils/dom';
import { icon } from '../icon';

/** Small diagrams for concept pages. Drawn with HTML so their text wraps, scales and can be read aloud. */

const note = (text?: string): string => (text ? `<span class="fig-note">${esc(text)}</span>` : '');

const flow = ({ steps, loop }: FlowFigure): string => `
  <ol class="flow ${loop ? 'flow--loop' : ''}">
    ${steps
      .map(
        ({ label, note: text, service }, i) => `
      <li class="flow-step">
        ${service ? icon(service, 'flow-mark') : `<span class="flow-mark" aria-hidden="true">${i + 1}</span>`}
        <span class="fig-label">${esc(label)}</span>${note(text)}
      </li>`
      )
      .join('')}
  </ol>
  ${loop ? `<p class="flow-return">${esc(loop)}</p>` : ''}`;

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

const scale = ({ steps, measure }: ScaleFigure): string => {
  const max = Math.max(...steps.map(({ level }) => level));
  const rows = steps.map(
    ({ label, note: text, level }) => `
      <li class="scale-step">
        <span class="fig-label">${esc(label)}</span>${note(text)}
        <span class="scale-bar" style="--share: ${level / max}"></span>
      </li>`
  );
  return `<ul class="scale">${rows.join('')}</ul><p class="fig-key">The bars show ${esc(lowerFirst(measure))}.</p>`;
};

const nest = ({ layers }: NestFigure): string =>
  layers.reduceRight(
    (inner, { label, note: text, frame }) => `
      <div class="nest" ${frame ? `data-frame="${esc(frame)}"` : ''}>
        <span class="fig-label">${esc(label)}</span>${note(text)}${inner}
      </div>`,
    ''
  );

const split = ({ sides }: SplitFigure): string => `
  <div class="split">
    ${sides
      .map(
        ({ title, items }) => `
      <div class="split-side">
        <p class="fig-label">${esc(title)}</p>
        <ul>${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
      </div>`
      )
      .join('')}
  </div>`;

const grid = ({ columns, rows, mark = [] }: GridFigure): string => {
  const cell = (text: string): string => `<td ${mark.includes(text) ? 'class="is-marked"' : ''}>${esc(text)}</td>`;
  return `
    <table class="fig-grid">
      <thead><tr><td></td>${columns.map((column) => `<th scope="col">${esc(column)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(({ label, cells }) => `<tr><th scope="row">${esc(label)}</th>${cells.map(cell).join('')}</tr>`).join('')}</tbody>
    </table>`;
};

const body = (figure: Figure): string => {
  switch (figure.kind) {
    case 'flow':
      return flow(figure);
    case 'scale':
      return scale(figure);
    case 'nest':
      return nest(figure);
    case 'split':
      return split(figure);
    case 'grid':
      return grid(figure);
  }
};

export const figureHtml = (figure: Figure): string => `
  <figure class="figure">
    <figcaption class="fig-caption">${esc(figure.caption)}</figcaption>
    ${body(figure)}
  </figure>`;
