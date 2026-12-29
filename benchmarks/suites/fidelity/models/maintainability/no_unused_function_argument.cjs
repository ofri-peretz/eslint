const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  LastUnused: 'function f(a, b) { return a; }',
  FirstUnused: 'function f(a, b) { return b; }',
  Used: 'function f(a) { return a; }',
  Underscore: 'function f(_a, b) { return b; }',
  Setter: 'const o = { set x(v) {} };',
  Arguments: 'function f(a) { return arguments.length; }',
  Property: 'class A { constructor(private a: string) {} }',
};

module.exports = {
  rule: 'no-unused-function-argument',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
