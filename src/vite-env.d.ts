/// <reference types="vite/client" />

/** Parts of the content files, cut by scripts/json-parts.mjs. */
declare module '*.json?part=tile' {
  const tiles: Record<string, import('./types').Service>;
  export default tiles;
}
declare module '*.json?part=page' {
  const pages: Record<string, import('./types').ServicePage>;
  export default pages;
}
declare module '*.json?part=card' {
  const cards: Omit<import('./types').ConceptCard, 'theme'>[];
  export default cards;
}
