const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'for (const a of b) {}',
  Ok1: 'for (const a of b ?? c) {}',
  Ok2: 'for (const a of b && []) {}',
  Ok3: 'if (b) for (const a of b) {}',
  Bad4: 'for (const a of b ?? []) {}',
  Bad5: 'for (const k in b || {}) {}',
};

module.exports = {
  rule: 'iteration-fallback-style',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
