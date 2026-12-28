const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  NoDot: 'export const x = <input type="file" accept="png" />;',
  Wildcard: 'export const x = <input type="file" accept="*/*" />;',
  Valid: 'export const x = <input type="file" accept=".png, image/*" />;',
  Text: 'export const x = <input type="text" accept="png" />;',
  Component: 'export const x = <Input type="file" accept="png" />;',
};

module.exports = {
  rule: 'no-invalid-file-input-accept',
  domain: 5,
  traces: 300,
  filename: 'src/app.tsx',
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
