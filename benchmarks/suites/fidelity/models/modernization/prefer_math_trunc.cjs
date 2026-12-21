const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Or: 'x | 0;',
  ShiftR: 'x >> 0;',
  ShiftL: 'x << 0;',
  Xor: 'x ^ 0;',
  Tilde2: '~~x;',
  Trunc: 'Math.trunc(x);',
  OrOne: 'x | 1;',
  UShift: 'x >>> 0;',
  Tilde1: '~x;',
  Left0: '0 | x;',
};

module.exports = {
  rule: 'prefer-math-trunc',
  domain: 10,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
