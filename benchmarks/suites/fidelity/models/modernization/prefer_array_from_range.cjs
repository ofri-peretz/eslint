const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  SpreadKeysLiteral: 'const x = [...Array(5).keys()];',
  SpreadKeysNew: 'const x = [...new Array(5).keys()];',
  SpreadKeysLength: 'const x = [...Array(a.length).keys()];',
  FromKeys: 'const x = Array.from(Array(5).keys());',
  UnknownLength: 'const x = [...Array(n).keys()];',
  NegativeLength: 'const x = [...Array(-1).keys()];',
  Entries: 'const x = [...Array(5).entries()];',
  FromLength: 'const x = Array.from({ length: 5 }, (_, i) => i);',
};

module.exports = {
  rule: 'prefer-array-from-range',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
