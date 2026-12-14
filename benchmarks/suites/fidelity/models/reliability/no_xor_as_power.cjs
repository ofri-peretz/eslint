const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OPERAND = { DecInt: '2', Hex: '0x2', Ident: 'x', Fraction: '2.5' };
const OP = { Xor: '^', Pow: '**', BitOr: '|' };

module.exports = {
  rule: 'no-xor-as-power',
  domain: 3 * 4 * 4,
  traces: 600,
  key: keyOf('op', 'left', 'right'),
  code: (s) =>
    [
      'declare const x: number;',
      `export const v = ${OPERAND[tag(s.left)]} ${OP[tag(s.op)]} ${OPERAND[tag(s.right)]};`,
      '',
    ].join('\n'),
};
