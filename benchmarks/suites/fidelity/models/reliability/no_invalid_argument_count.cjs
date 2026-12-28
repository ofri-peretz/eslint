const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  TooMany: 'export const x = Math.abs(1, 2);',
  TooFew: 'export const x = JSON.parse();',
  Bracket: 'export const x = Math["abs"](1, 2);',
  Right: 'export const x = Math.abs(1);',
  Spread: 'export const x = (a) => Math.abs(...a);',
  Shadowed:
    'const Math = { abs: (a, b) => a + b };\nexport const x = Math.abs(1, 2);',
};

module.exports = {
  rule: 'no-invalid-argument-count',
  domain: 6,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
