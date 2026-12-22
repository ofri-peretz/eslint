const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OP = { Mul: '*', BitAnd: '&', Div: '/', Add: '+', BitOr: '|' };

module.exports = {
  rule: 'no-always-zero-arithmetic',
  domain: 5 * 3 * 2,
  traces: 300,
  key: keyOf('op', 'zero', 'series'),
  code: (s) => {
    const z = tag(s.zero);
    const l = z === 'ZeroLeft' ? '0' : 'x';
    const r = z === 'ZeroRight' ? '0' : 'y';
    return [
      'declare const x: number, y: number;',
      `export const v = ${l} ${OP[tag(s.op)]} ${r};`,
      ...(s.series ? ['export const w = 1 * y;'] : []),
      '',
    ].join('\n');
  },
};
