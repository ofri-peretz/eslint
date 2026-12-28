const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Index:
    'export function f(a) {\n  for (let i = 0; i < a.length; i++) {\n    use(a[i]);\n  }\n}',
  Bracket:
    'export function f(a) {\n  for (let i = 0; i < a["length"]; i += 1) {\n    use(a[i]);\n  }\n}',
  Writes:
    'export function f(a) {\n  for (let i = 0; i < a.length; i++) {\n    a[i] = 0;\n  }\n}',
  IndexUsed:
    'export function f(a) {\n  for (let i = 0; i < a.length; i++) {\n    use(i);\n  }\n}',
  Step: 'export function f(a) {\n  for (let i = 0; i < a.length; i += 2) {\n    use(a[i]);\n  }\n}',
};

module.exports = {
  rule: 'no-for-loop',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
