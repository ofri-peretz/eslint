const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Values: 'export const x = [1].values().filter(async (v) => v);',
  Bracket: 'export const x = [1].values()["filter"](async (v) => v);',
  Array: 'export const x = [1].map(async (v) => v);',
  SyncCallback: 'export const x = [1].values().map((v) => v);',
  Unknown: 'export function f(s) {\n  return s.map(async (v) => v);\n}',
};

module.exports = {
  rule: 'no-async-iterator-callback',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
