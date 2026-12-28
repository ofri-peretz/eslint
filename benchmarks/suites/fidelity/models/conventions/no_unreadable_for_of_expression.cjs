const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'for (const a of b) {}',
  Ok1: 'for (const a of this.b.c) {}',
  Ok2: 'for (const a of Object.keys(b)) {}',
  Ok3: 'async () => { for (const a of await f()) {} };',
  Bad4: 'for (const a of b.filter((x) => x).map(f)) {}',
  Bad5: 'for (const a of b ? c : d) {}',
  Bad6: 'for (const a of b[c]) {}',
  Bad7: 'for (const a of f((x) => x)) {}',
};

module.exports = {
  rule: 'no-unreadable-for-of-expression',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
