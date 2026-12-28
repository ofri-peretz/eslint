const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Return:
    'export function f(s) {\n  const r = 1;\n  if (s) return;\n  return r;\n}',
  Throw:
    'export function f(s) {\n  const r = 1;\n  if (s) throw s;\n  return r;\n}',
  ReadByExit:
    'export function f(s) {\n  const r = 1;\n  if (s) return r;\n  return 2;\n}',
  Ordered:
    'export function f(a) {\n  const r = a.pop();\n  if (a.length) return;\n  return r;\n}',
  Hook: 'export function f(s) {\n  const r = useThing();\n  if (s) return;\n  return r;\n}',
};

module.exports = {
  rule: 'no-declarations-before-early-exit',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
