const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  TestOnly: 'for (; i < n;) { i++; }',
  Init: 'for (let i = 0; i < n;) { i++; }',
  Update: 'for (; i < n; i++) {}',
  Infinite: 'for (;;) {}',
  While: 'while (i < n) { i++; }',
};

module.exports = {
  rule: 'prefer-while',
  domain: 5,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
