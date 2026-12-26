const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Name: 'class A { static m() { return A.x; } }',
  This: 'class A { static m() { return this.x; } }',
  Write: 'class A { static m() { A.n = 1; } }',
  Instance: 'class A { m() { return A.x; } }',
  Super: 'class A extends B { static m() { return B.x(); } }',
  Construct: 'class A { static m() { return new A(); } }',
};

module.exports = {
  rule: 'class-reference-in-static-methods',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
