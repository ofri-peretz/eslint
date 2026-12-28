const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Local:
    'export function f() {\n  let a = [1, 2, 3];\n  a.splice(1, 1);\n  return a.length;\n}',
  Bracket:
    'export function f() {\n  let a = [1, 2, 3];\n  a["splice"](1, 1);\n  return a.length;\n}',
  Param: 'export function f(a) {\n  a.splice(1, 1);\n}',
  UsedResult:
    'export function f() {\n  let a = [1, 2, 3];\n  return a.splice(1, 1);\n}',
  Escapes:
    'export function f(g) {\n  let a = [1, 2, 3];\n  g(a);\n  a.splice(1, 1);\n}',
};

module.exports = {
  rule: 'no-array-splice',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
