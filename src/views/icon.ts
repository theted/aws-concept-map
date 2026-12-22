import spriteUrl from '../assets/aws-icons.svg?url';
import { esc } from '../utils/dom';

/** An AWS architecture icon from the sprite. Decorative: names always appear as text beside it. */
export const icon = (id: string, className = 'icon'): string =>
  `<svg class="${className}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="${spriteUrl}#${esc(id)}"></use></svg>`;

/** A row of service icons that previews a tour or comparison. */
export const iconStrip = (ids: readonly string[]): string =>
  `<span class="icon-strip">${[...new Set(ids)].map((id) => icon(id)).join('')}</span>`;
