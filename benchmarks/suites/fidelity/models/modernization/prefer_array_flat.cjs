const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  FlatMapIdentity: 'const x = a.flatMap((v) => v);',
  ReduceConcat: 'const x = a.reduce((p, c) => p.concat(c), []);',
  ConcatSpread: 'const x = [].concat(...a);',
  FlatMapTransform: 'const x = a.flatMap((v) => [v, v]);',
  ReduceInit: 'const x = a.reduce((p, c) => p.concat(c), [0]);',
  Flat: 'const x = a.flat();',
  ConcatNonEmpty: 'const x = [1].concat(...a);',
  FlatMapIndex: 'const x = a.flatMap((v, i) => v);',
};

module.exports = {
  rule: 'prefer-array-flat',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
