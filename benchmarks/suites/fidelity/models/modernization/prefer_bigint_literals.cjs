const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Number: 'BigInt(1);',
  String: "BigInt('1');",
  Hex: 'BigInt(0xff);',
  Variable: 'BigInt(a);',
  Fraction: 'BigInt(1.5);',
  Negative: 'BigInt(-1);',
  Literal: '1n;',
  Member: 'a.BigInt(1);',
};

module.exports = {
  rule: 'prefer-bigint-literals',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
