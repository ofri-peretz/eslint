const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-outer-scope-in-isolated-function',
  domain: 4,
  traces: 120,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      MarkedUsesOuter: src(
        'const x = 1;',
        '/** @isolated */',
        'export function f() { return x; }',
      ),
      MarkedUsesLocal: src(
        '/** @isolated */',
        'export function f(a: number) { const b = Math.max(a, 1); return b; }',
      ),
      MakeSynchronousUsesOuter: src(
        'declare function makeSynchronous<T>(fn: T): T;',
        'const x = 1;',
        'export const f = makeSynchronous(() => x);',
      ),
      UnmarkedUsesOuter: src(
        'const x = 1;',
        'export function f() { return x; }',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
