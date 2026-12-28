const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: 'const a = {   };',
  Bad1: 'if (a) { }',
  Bad2: 'class A {\n}',
  Bad3: 'class A { static { } }',
  Ok0: 'const a = {};',
  Ok1: 'if (a) {}',
  Ok2: 'class A {}',
  Ok3: 'if (a) { /* why */ }',
};

module.exports = {
  rule: 'empty-brace-spaces',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
