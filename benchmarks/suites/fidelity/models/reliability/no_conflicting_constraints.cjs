const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Lengths: 'export const x = <input minLength={6} maxLength={5} />;',
  Range: 'export const x = <input type="number" min="9" max="1" />;',
  Equal: 'export const x = <input type="number" min="1" max="1" />;',
  Spread:
    'export const x = (p) => <input {...p} minLength={9} maxLength={1} />;',
  Component: 'export const x = <Input minLength={9} maxLength={1} />;',
};

module.exports = {
  rule: 'no-conflicting-constraints',
  domain: 5,
  traces: 300,
  filename: 'src/app.tsx',
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
