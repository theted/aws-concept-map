import { TOUR_GOALS } from '../../config/facets';
import type { AppContext } from '../../state/context';
import type { Tour, TourGoal } from '../../types';
import { esc } from '../../utils/dom';
import { card, section, topbar } from './fragments';

const storyCard = ({ id, title, summary, steps }: Tour): string =>
  card(`data-tour="${esc(id)}"`, title, summary, steps.map(({ service }) => service));

export const storiesView = ({ tours }: AppContext): string => {
  const goals = (Object.keys(TOUR_GOALS) as TourGoal[])
    .map((goal) => ({ goal, list: tours.filter((tour) => tour.goal === goal) }))
    .filter(({ list }) => list.length > 0);

  return `
    <div class="panel-body">
      ${topbar('Stories', 'Close stories')}
      <h2 class="panel-title">Follow a design, step by step</h2>
      <p class="lead">${tours.length} common architectures, drawn on the map one service at a time. Each ends with the trade-off to remember.</p>
      ${goals.map(({ goal, list }) => section(TOUR_GOALS[goal], `<ul class="card-list">${list.map(storyCard).join('')}</ul>`)).join('')}
    </div>`;
};
