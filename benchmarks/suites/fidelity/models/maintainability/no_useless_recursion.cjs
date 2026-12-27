const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Tail: 'function g(a, b) { if (b === 0) return a; return g(b, a % b); }',
  NotTail: 'function f(n) { return n * f(n - 1); }',
  Member: 'const o = { f(n) { return this.f(n); } };',
  InTry: 'function f(n) { try { return f(n - 1); } catch { return 0; } }',
  Generator: 'function* f(n) { return f(n - 1); }',
  Shadowed: 'function f(f) { return f(1); }',
  Loop: 'function g(a) { while (a) a -= 1; return a; }',
};

module.exports = {
  rule: 'no-useless-recursion',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
