const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

// The text after the target: `x =+ y`, `x = +y`, `x=-y`.
const OP = {
  PlusGlued: ' =+ y',
  MinusGlued: ' =- y',
  BangGlued: ' =! y',
  SpacedUnary: ' = +y',
  Compound: ' += y',
  NoSpaces: '=-y',
};

module.exports = {
  rule: 'no-transposed-assignment-operator',
  domain: 6 * 2,
  traces: 200,
  key: keyOf('shape', 'host'),
  code: (s) => {
    const shape = tag(s.shape);
    const line =
      tag(s.host) === 'Init' && shape !== 'Compound'
        ? `  let x${OP[shape]};`
        : `  let x: any = 0;\n  x${OP[shape]};`;
    return `export function update(y: any) {\n${line}\n  return x;\n}\n`;
  },
};
