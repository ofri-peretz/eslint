const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  NullishAssign: 'function f(a) { a = a ?? 1; }',
  NullishOp: 'function f(a) { a ??= 1; }',
  ArrowAssign: 'const f = (a) => { a = a ?? 1; };',
  Dynamic: 'function f(a) { a = a ?? g(); }',
  NotFirst: 'function f(a) { log(); a = a ?? 1; }',
  NotLast: 'function f(a, b) { a = a ?? 1; }',
  UntypedOr: 'function f(a) { a = a || 1; }',
  ReadFallback: 'function f(a) { return a ?? 1; }',
};

module.exports = {
  rule: 'prefer-default-parameters',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
