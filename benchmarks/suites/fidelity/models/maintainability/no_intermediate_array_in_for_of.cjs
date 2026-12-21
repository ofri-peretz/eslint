const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-intermediate-array-in-for-of',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      MapInHeader: src(
        'declare const xs: number[];',
        'for (const x of xs.map((n) => n + 1)) void x;',
        'export {};',
      ),
      FilterInHeader: src(
        'declare const xs: number[];',
        'for (const x of xs.filter(Boolean)) void x;',
        'export {};',
      ),
      PlainArray: src(
        'declare const xs: number[];',
        'for (const x of xs) void x;',
        'export {};',
      ),
      SliceInHeader: src(
        'declare const xs: number[];',
        'for (const x of xs.slice(1)) void x;',
        'export {};',
      ),
      LazyHelper: src(
        'declare const s: Set<number>;',
        'for (const x of s.values().map((n) => n)) void x;',
        'export {};',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
