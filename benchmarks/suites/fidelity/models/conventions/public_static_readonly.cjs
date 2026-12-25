const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Mutable: 'class C { static a = 1; }',
  Readonly: 'class C { static readonly a = 1; }',
  Private: 'class C { private static a = 1; }',
  Hash: 'class C { static #a = 1; }',
  Instance: 'class C { a = 1; }',
  Computed: "class C { static ['a'] = 1; }",
};

module.exports = {
  rule: 'public-static-readonly',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
