const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-array-flat-map',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      MapOne: src(
        'declare const rows: { id: number }[];',
        'const ids = rows.flatMap((row) => [row.id]);',
      ),
      TwoItems: src(
        'declare const rows: number[];',
        'const ids = rows.flatMap((row) => [row, row]);',
      ),
      BlockBody: src(
        'declare const rows: number[];',
        'const ids = rows.flatMap((row) => { return [row]; });',
      ),
      AsyncArrow: src(
        'declare const rows: number[];',
        'const ids = rows.flatMap(async (row) => [row]);',
      ),
      Spread: src(
        'declare const rows: number[][];',
        'const ids = rows.flatMap((row) => [...row]);',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
