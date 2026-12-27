const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Overwritten: 'function h() { let a = f(); a = g(); return a; }',
  NeverRead: 'function h() { const a = f(); }',
  Read: 'function h() { let a = f(); use(a); a = g(); return a; }',
  Closure: 'function h() { let a = f(); return () => a; }',
  Placeholder: 'function h() { let a = 0; a = f(); return a; }',
  InTry:
    'function h() { let a; try { a = f(); a = g(); } catch (e) {} return a; }',
  Module: 'let a = f(); a = g();',
};

module.exports = {
  rule: 'no-dead-store',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
