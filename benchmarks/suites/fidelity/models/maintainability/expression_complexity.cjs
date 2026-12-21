const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Three: 'x = a && b && c && d;',
  Four: 'x = a && b && c && d && e;',
  Nullish: 'x = a ?? b ?? c ?? d ?? e;',
  CallArgumentResets: 'x = a && b && c && f(d && e && g);',
  TernaryMix: 'x = a ? b && c : d || e ? f : g;',
};

module.exports = {
  rule: 'expression-complexity',
  domain: 5,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
