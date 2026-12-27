const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'const [, a] = b;',
  Ok1: 'const [, a, , c] = b;',
  Bad2: 'const [, , a] = b;',
  Bad3: '[a.b] = c;',
};

module.exports = {
  rule: 'no-unreadable-array-destructuring',
  domain: 4,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
