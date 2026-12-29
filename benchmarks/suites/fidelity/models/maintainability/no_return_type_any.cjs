const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  AllString: 'export function f(): any { return "a"; }',
  AllNumber:
    'export function f(x: boolean): any { if (x) return 1; return 2; }',
  Typed: 'export function f(): string { return "a"; }',
  Mixed: 'export function f(x: boolean): any { if (x) return 1; return "a"; }',
  Object: 'export function f(): any { return { a: 1 }; }',
};

module.exports = {
  rule: 'no-return-type-any',
  domain: 5,
  traces: 125,
  key: keyOf('shape'),
  typed: true,
  files: () => ({}),
  code: (s) => src(BODY[tag(s.shape)]),
};
