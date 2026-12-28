const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'class A {}',
  Ok1: 'class A { static a() {} b() {} }',
  Ok2: 'class A extends B { static a() {} }',
  Ok3: 'class A { static #a = 1; }',
  Bad4: 'class A { static a() {} static b = 1; }',
  Bad5: 'const A = class { static a() {} };',
};

module.exports = {
  rule: 'no-static-only-class',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
