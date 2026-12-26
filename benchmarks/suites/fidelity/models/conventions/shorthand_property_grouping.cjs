const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Start: 'const o = { b, a: 1 };',
  End: 'const o = { a: 1, b };',
  Middle: 'const o = { a: 1, b, c: 2 };',
  Spread: 'const o = { a, ...r, x: 1, b };',
  AllShort: 'const o = { a, b };',
  Both: 'const o = { a, x: 1, b };',
};

module.exports = {
  rule: 'shorthand-property-grouping',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
