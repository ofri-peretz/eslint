const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Chain: 'const f = () => a\n  .b();',
  Concise: 'const f = () => a.b();',
  Block: 'const f = () => {\n  return a;\n};',
  Object: 'const f = () => ({\n  a,\n});',
  Work: 'const f = () => { go(); return a; };',
  Comment: 'const f = () => {\n  // why\n  return a;\n};',
};

module.exports = {
  rule: 'consistent-arrow-return-style',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
