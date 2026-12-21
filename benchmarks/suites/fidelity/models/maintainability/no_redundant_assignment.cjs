const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-redundant-assignment',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      RepeatedLiteral: src(
        'export function f() {',
        '  let a = 1;',
        '  a = 1;',
        '  return a;',
        '}',
      ),
      DifferentValue: src(
        'export function f() {',
        '  let a = 1;',
        '  a = 2;',
        '  return a;',
        '}',
      ),
      CallInBetween: src(
        'declare function g(): void;',
        'export function f() {',
        '  let a = 1;',
        '  g();',
        '  a = 1;',
        '  return a;',
        '}',
      ),
      CopyRepeated: src(
        'export function f(b: number) {',
        '  let a = b;',
        '  a = b;',
        '  return a;',
        '}',
      ),
      CopySourceWritten: src(
        'export function f(b: number) {',
        '  let a = b;',
        '  b = 1;',
        '  a = b;',
        '  return a;',
        '}',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
