const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Truthy: 'const o = {};\nexport function f(k) {\n  if (o[k]) return 1;\n}',
  In: 'const o = {};\nexport const f = (k) => k in o;',
  HasOwn:
    'const o = {};\nexport function f(k) {\n  if (Object.hasOwn(o, k)) return 1;\n}',
  Guarded:
    'const o = {};\nexport function f(k) {\n  if (Object.hasOwn(o, k) && o[k]) return 1;\n}',
  ForKeys:
    'const o = {};\nfor (const k of Object.keys(o)) {\n  if (o[k]) use(k);\n}',
  FixedKey: 'const o = {};\nexport const x = o["a"] ? 1 : 2;',
  ArrayIndex: 'const a = [1];\nexport const f = (i) => (a[i] ? 1 : 2);',
};

module.exports = {
  rule: 'no-computed-property-existence-check',
  domain: 7,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
