const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  ToReversedFind: 'const x = a.toReversed().find(f);',
  ToReversedReduce: 'const x = a.toReversed().reduce((p, c) => p + c, 0);',
  ReverseLiteralFind: 'const x = [1, 2].reverse().find(f);',
  ReverseSliceFind: 'const x = a.slice().reverse().find(f);',
  ReverseNamedFind: 'const x = a.reverse().find(f);',
  ToReversedFindIndex: 'const x = a.toReversed().findIndex(f);',
  ToReversedFilter: 'const x = a.toReversed().filter(f);',
  FindLast: 'const x = a.findLast(f);',
};

module.exports = {
  rule: 'prefer-array-last-methods',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
