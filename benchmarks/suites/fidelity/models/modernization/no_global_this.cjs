const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Assign: 'this.a = 1;',
  Call: 'this.f();',
  Arrow: 'const f = () => this.x;',
  Method: 'class A { m() { return this.x; } }',
  Func: 'function f() { return this.x; }',
  Field: 'class A { a = this.b; }',
  Global: 'globalThis.a = 1;',
};

module.exports = {
  rule: 'no-global-this',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
