/**
 * For the icon sprite: two decimals on a 64-unit icon are finer than any screen shows, and save a quarter
 * of the download. The ids and the symbols that nothing in the file itself uses have to stay.
 */
export default {
  floatPrecision: 2,
  multipass: true,
  plugins: [
    { name: 'preset-default', params: { overrides: { cleanupIds: false, removeHiddenElems: false, removeUselessDefs: false } } },
  ],
};
