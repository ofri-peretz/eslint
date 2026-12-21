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
  Read: 'const v = this.value;',
  Argument: 'register(this);',
  NestedArrow: 'const f = () => () => this.x;',
  ThisParam: 'function f(this: Window) { return this.x; }',
  StaticBlock: 'class A { static { this.x = 1; } }',
  Template: 'const s = `${this.x}`;',
};

module.exports = {
  rule: 'no-global-this',
  domain: 13,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
