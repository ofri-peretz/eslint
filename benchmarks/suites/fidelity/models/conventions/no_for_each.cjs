const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'for (const a of b) f(a);',
  Ok1: 'b.forEach();',
  Ok2: 'b.forEach("x");',
  Ok3: 'b.forEach(f, 1, 2);',
  Bad4: 'items.forEach(f);',
  Bad5: 'items?.forEach((x) => x);',
};

module.exports = {
  rule: 'no-for-each',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
