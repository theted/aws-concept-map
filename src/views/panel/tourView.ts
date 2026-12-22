import type { AppContext } from '../../state/context';
import type { Tour } from '../../types';
import { esc } from '../../utils/dom';
import { icon } from '../icon';
import { serviceName, topbar } from './fragments';

const stepItem = (tour: Tour, index: number, current: number, ctx: AppContext): string => {
  const { service, text } = tour.steps[index];
  const name = serviceName(service, ctx);
  const isCurrent = index === current;
  const state = isCurrent ? 'is-current' : index < current ? 'is-done' : '';
  return `
    <li class="step ${state}" ${isCurrent ? 'aria-current="step"' : ''}>
      <button type="button" class="step-head" data-step="${index}">
        <span class="step-num">${index + 1}</span>
        ${icon(service)}
        <span class="step-name">${name}</span>
      </button>
      <p class="step-text">${esc(text)}</p>
      ${isCurrent ? `<button type="button" class="text-btn" data-service="${esc(service)}">Read about ${name}</button>` : ''}
    </li>`;
};

export const tourView = (tour: Tour, current: number, ctx: AppContext): string => {
  const total = tour.steps.length;
  const isLast = current === total - 1;
  const progress = ((current + 1) / total) * 100;

  return `
    <div class="panel-body panel-body--tour">
      ${topbar(`Step ${current + 1} of ${total}`, 'Leave this story')}
      <h2 class="panel-title">${esc(tour.title)}</h2>
      <p class="lead">${esc(tour.summary)}</p>
      <div class="progress" role="progressbar" aria-label="Story progress" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${current + 1}">
        <span style="width:${progress}%"></span>
      </div>
      <ol class="steps">${tour.steps.map((_, i) => stepItem(tour, i, current, ctx)).join('')}</ol>
      ${isLast ? `<p class="callout callout--end"><strong>Watch out.</strong> ${esc(tour.watchOut)}</p>` : ''}
    </div>
    <div class="tour-nav">
      <button type="button" class="btn" data-action="prev" ${current === 0 ? 'disabled' : ''}>Back</button>
      <button type="button" class="btn btn--primary" data-action="${isLast ? 'close' : 'next'}">${isLast ? 'Finish' : 'Next'}</button>
    </div>`;
};
