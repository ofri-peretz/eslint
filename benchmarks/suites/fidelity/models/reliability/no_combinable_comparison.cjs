const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OP = { Eq: '===', Ne: '!==', Lt: '<', Le: '<=', Gt: '>', Ge: '>=' };
const LOGIC = { Or: '||', And: '&&', Nullish: '??' };

module.exports = {
  rule: 'no-combinable-comparison',
  domain: 3 * 6 * 6 * 5,
  traces: 8000,
  key: keyOf('logic', 'op1', 'op2', 'operands'),
  code: (s) => {
    const o = tag(s.operands);
    const [a, b, c, d] =
      o === 'SameIds'
        ? ['a', 'b', 'a', 'b']
        : o === 'SameMembers'
          ? ['p.x', 'q[0]', 'p.x', 'q[0]']
          : o === 'Swapped'
            ? ['a', 'b', 'b', 'a']
            : o === 'Different'
              ? ['a', 'b', 'a', 'c']
              : ['g()', 'b', 'g()', 'b'];
    const expr = `(${a} ${OP[tag(s.op1)]} ${b}) ${LOGIC[tag(s.logic)]} (${c} ${OP[tag(s.op2)]} ${d})`;
    return [
      'declare const a: number, b: number, c: number;',
      'declare const p: any, q: any;',
      'declare function g(): number;',
      `export const r = ${expr};`,
      '',
    ].join('\n');
  },
};
