const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  TwoReturns: 'function f() { if (a) return; if (b) return; }',
  TwoContinues: 'for (;;) { if (a) continue; if (b) continue; }',
  DifferentValues: 'function f() { if (a) return 1; if (b) return 2; }',
  Separated: 'function f() { if (a) return; log(); if (b) return; }',
  Combined: 'function f() { if (a || b) return; }',
  ElseBranch: 'function f() { if (a) return; else log(); if (b) return; }',
};

module.exports = {
  rule: 'prefer-combined-guards',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
