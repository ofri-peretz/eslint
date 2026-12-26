const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  One: 'for (;;) { break; }',
  Two: 'for (;;) { if (a) continue; break; }',
  While: 'while (a) { if (b) continue; break; }',
  Switch: 'for (;;) { switch (a) { case 1: break; case 2: break; } }',
  Nested: 'for (;;) { for (;;) { break; } break; }',
  Label: 'a: for (;;) { for (;;) { break a; } break; }',
};

module.exports = {
  rule: 'too-many-break-or-continue-in-loop',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
