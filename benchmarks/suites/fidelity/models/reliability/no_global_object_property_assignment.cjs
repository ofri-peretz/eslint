const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Window: 'window.total = 1;',
  Bracket: 'globalThis["total"] = 1;',
  Shadowed: 'const window = {};\nwindow.total = 1;\nexport { window };',
  Read: 'export const x = window.total;',
};

module.exports = {
  rule: 'no-global-object-property-assignment',
  domain: 4,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
