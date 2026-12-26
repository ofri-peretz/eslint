const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  TrueAnd: 'const r = true && x;',
  FalseOr: 'const r = false || x;',
  AndTrueInIf: 'if (ok === 1 && true) {}',
  FalseAnd: 'const r = false && expensive();',
  ValueAndTrue: 'const r = x && true;',
  ValueOrFalse: 'const r = x || false;',
  Nullish: 'const r = x ?? true;',
};

module.exports = {
  rule: 'no-useless-logical-operand',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
