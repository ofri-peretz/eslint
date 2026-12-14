const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LEFT = { Bang: '!a', DoubleBang: '!!a', ParenBang: '(!a)', Plain: 'a' };
const OP = {
  StrictEq: '===',
  StrictNe: '!==',
  LooseEq: '==',
  LooseNe: '!=',
  Less: '<',
};

module.exports = {
  rule: 'no-negated-equality-operand',
  domain: 4 * 5,
  traces: 300,
  key: keyOf('left', 'op'),
  code: (s) =>
    [
      'declare const a: any, b: any;',
      `export const v = ${LEFT[tag(s.left)]} ${OP[tag(s.op)]} b;`,
      '',
    ].join('\n'),
};
