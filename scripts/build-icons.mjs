/**
 * Builds src/assets/aws-icons.svg: one <symbol> per service, from the AWS Architecture Icons.
 *
 * The sprite is committed, so this only needs to run when icon-map.json changes:
 *   npm pack aws-icons@3.3.0 && tar xzf aws-icons-3.3.0.tgz
 *   node scripts/build-icons.mjs ./package/icons
 *   npx svgo@4 --config scripts/svgo.config.mjs src/assets/aws-icons.svg
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../src/assets/aws-icons.svg');
const SIZE = 64;
/** Resource icons are bare glyphs; inset them on a colored square so they match service icons. */
const GLYPH_INSET = 11;

/** Drawn here because the official set has no icon for them. */
const CUSTOM = {
  securitygroup: `<path fill="#8c4fff" d="M0 0h64v64H0z"/><g fill="none" stroke="#fff" stroke-width="2"><path d="M32 12l17 6v12c0 11-7 18.500-17 22-10-3.500-17-11-17-22V18z"/><path d="M24 32l6 6 11-12"/></g>`,
  strands: `<path fill="#c925d1" d="M0 0h64v64H0z"/><g fill="none" stroke="#fff" stroke-width="2"><path d="M22 11c0 11 20 10 20 21S22 42 22 53M42 11c0 4-2.700 6.500-6 8.700M28 24.500c-3.300 2.100-6 4.300-6 7.500s2.700 5.400 6 7.500M36 44.300c3.300 2.200 6 4.700 6 8.700"/><path d="M25 15h14M25 49h14"/></g>`,
  appstream: `<path fill="#01a88d" d="M0 0h64v64H0z"/><g fill="none" stroke="#fff" stroke-width="2"><path d="M12 15h40v27H12zM24 51h16M32 42v9M12 22h40"/><path d="M28 27.500l9 5-9 5z"/></g>`,
};

const [iconsDir] = process.argv.slice(2);
if (!iconsDir) throw new Error('Usage: node scripts/build-icons.mjs <path to aws-icons/icons>');

const inner = (svg) =>
  svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>.*?<\/title>/, '');

const sizeOf = (svg) => Number(/viewBox="0 0 (\d+)/.exec(svg)?.[1] ?? SIZE);

const onSquare = (svg, background) => {
  const glyphColor = /fill="(#[0-9a-f]{6})"/i.exec(svg)?.[1] ?? '#8c4fff';
  const color = background ?? glyphColor;
  const scale = (SIZE - GLYPH_INSET * 2) / sizeOf(svg);
  const glyph = inner(svg).replaceAll(`fill="${glyphColor}"`, 'fill="#fff"');
  return `<path fill="${color}" d="M0 0h64v64H0z"/><g transform="translate(${GLYPH_INSET} ${GLYPH_INSET}) scale(${scale})">${glyph}</g>`;
};

/** Category icons carry a gray outline that service icons lack; crop it to the 64px square inside. */
const withoutFrame = (svg) =>
  `<g transform="translate(-5 -5)">${inner(svg).replace(/<path stroke="#879196"[^>]*\/>/, '')}</g>`;

const symbolBody = (ref) => {
  if (ref.startsWith('@self/')) return CUSTOM[ref.slice('@self/'.length)];
  // `@resource/Users#8c4fff` paints the glyph on that color instead of its own.
  const [name, background] = ref.split('#');
  const path = name.startsWith('@') ? name.slice(1) : `architecture-service/${name}`;
  const svg = readFileSync(join(iconsDir, `${path}.svg`), 'utf8');
  if (path.startsWith('resource/')) return onSquare(svg, background && `#${background}`);
  if (path.startsWith('category/')) return withoutFrame(svg);
  const size = sizeOf(svg);
  return size === SIZE ? inner(svg) : `<g transform="scale(${SIZE / size})">${inner(svg)}</g>`;
};

const map = JSON.parse(readFileSync(join(HERE, 'icon-map.json'), 'utf8'));
const symbols = Object.entries(map).map(
  ([id, ref]) => `<symbol id="${id}" viewBox="0 0 ${SIZE} ${SIZE}">${symbolBody(ref)}</symbol>`
);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`);
console.log(`${symbols.length} icons written`);
