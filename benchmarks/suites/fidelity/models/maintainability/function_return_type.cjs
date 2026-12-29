const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Mixed: 'export function f(x: boolean) { if (x) return "a"; return 1; }',
  Same: 'export function f(x: boolean) { if (x) return "a"; return "b"; }',
  Nullable: 'export function f(x: boolean) { if (x) return "a"; return null; }',
  Validator:
    'export function f(x: boolean) { if (x) return true; return "why"; }',
  This: 'export class A { n = 0; f(x: boolean) { if (x) return this; return this; } }',
};

module.exports = {
  rule: 'function-return-type',
  domain: 5,
  traces: 125,
  key: keyOf('shape'),
  typed: true,
  files: () => ({}),
  code: (s) => src(BODY[tag(s.shape)]),
};
