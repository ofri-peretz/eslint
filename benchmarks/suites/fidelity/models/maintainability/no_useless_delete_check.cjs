const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  MapHas: 'const m = new Map(); if (m.has(k)) m.delete(k);',
  InObject: "const o = { a: 1 }; if ('a' in o) delete o.a;",
  Plain: 'const m = new Map(); m.delete(k);',
  Else: 'const m = new Map(); if (m.has(k)) m.delete(k); else f();',
  OtherKey: 'const m = new Map(); if (m.has(k)) m.delete(j);',
  Parameter: 'function f(m) { if (m.has(k)) m.delete(k); }',
};

module.exports = {
  rule: 'no-useless-delete-check',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
