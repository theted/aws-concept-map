import { MAX_MIXUPS_SHOWN } from '../../config/constants';
import { comparisonOfPair, mixId } from '../../data/comparisons';
import type { AppContext } from '../../state/context';
import { topMixups } from '../../state/mixups';
import type { Mixups } from '../../types';
import { esc } from '../../utils/dom';
import { card, section } from './fragments';

const mixupCard = ([a, b]: [string, string], ctx: AppContext): string => {
  const written = comparisonOfPair(ctx, a, b);
  return card(
    `data-comparison="${esc(mixId(a, b))}"`,
    `${ctx.services[a].name} or ${ctx.services[b].name}`,
    written ? `Also covered in “${written.title}”.` : `When is it ${ctx.services[a].name}, and when ${ctx.services[b].name}?`,
    [a, b]
  );
};

/** Built from the user's own wrong answers; absent until there are some. */
export const mixupsSection = (mixups: Mixups, ctx: AppContext): string => {
  // A saved pair may name a service that no longer exists.
  const pairs = topMixups(mixups, MAX_MIXUPS_SHOWN).filter((pair) => pair.every((id) => Object.hasOwn(ctx.services, id)));
  if (pairs.length === 0) return '';
  return section(
    'Services you mix up',
    `<p class="prose">From your practice answers, saved in this browser. A pair leaves the list once you answer for it correctly.</p>
     <ul class="card-list card-list--spaced">${pairs.map((pair) => mixupCard(pair, ctx)).join('')}</ul>
     <button type="button" class="text-btn" data-action="forget-mixups">Forget these</button>`
  );
};
