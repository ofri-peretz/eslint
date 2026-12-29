const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  WrapResult: 'const c = new Set(new Set(a).union(b));',
  WrapArg:
    'const a = new Set(x), b = new Set(y); const c = a.union(new Set(b));',
  WrapReceiver: 'const c = new Set(a).union(b);',
  Unknown: 'function f(a, b) { return new Set(a.union(b)); }',
  Plain: 'const s = new Set(list);',
  Shadowed: 'class Set {} const c = new Set(new Set(a).union(b));',
};

module.exports = {
  rule: 'no-useless-set-construction',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
