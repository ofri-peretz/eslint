const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'a.reduce((s, x) => s + x, 0);',
  Ok1: 'a.map(f);',
  Ok2: 'reduce(f);',
  Ok3: 'a.reduce();',
  Bad4: 'a.reduce(f, 0);',
  Bad5: 'a.reduceRight((s, x) => { return s; });',
  Bad6: '[].reduce.call(a, f);',
};

module.exports = {
  rule: 'no-array-reduce',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
