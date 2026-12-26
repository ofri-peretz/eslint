const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Filled: 'const o = {};\no.a = 1;',
  Literal: 'const o = { a: 1 };',
  Reads: 'const o = { a: 1 };\no.b = o.a;',
  Apart: 'const o = {};\nf();\no.a = 1;',
  Computed: "const o = {};\no['a'] = 1;",
  Proto: 'const o = {};\no.__proto__ = p;',
};

module.exports = {
  rule: 'prefer-object-literal',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
