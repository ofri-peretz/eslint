const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-array-flat-depth',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      Flat1: src(
        'declare const rows: unknown[][];',
        'const values = rows.flat(1);',
      ),
      Flat2: src(
        'declare const rows: unknown[][];',
        'const values = rows.flat(2);',
      ),
      FlatNone: src(
        'declare const rows: unknown[][];',
        'const values = rows.flat();',
      ),
      FlatVariable: src(
        'declare const rows: unknown[][];',
        'declare const d: number;',
        'const values = rows.flat(d);',
      ),
      FlatInfinity: src(
        'declare const rows: unknown[][];',
        'const values = rows.flat(Infinity);',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
