const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  UnusedLocal: 'function f() { const a = 1; }',
  UnusedFn: 'function f() { function g() {} }',
  OnlyWritten: 'function f() { let n = 0; n += 1; }',
  Read: 'function f() { const a = 1; return a; }',
  Module: 'const a = 1;',
  Param: 'function f(a) {}',
  RestSibling: 'function f(o) { const { a, ...rest } = o; return rest; }',
};

module.exports = {
  rule: 'no-unused-vars',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
