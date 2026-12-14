const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OP = { Add: '+', Sub: '-', Mul: '*', Shl: '<<', LogicalOr: '||' };
// [assignment target, the same-looking reference on the right]
const REF = {
  Ident: ['a', 'a'],
  DotVsIndex: ['o.x', 'o["x"]'],
  VarVsLiteralIndex: ['o[k]', 'o["k"]'],
};
const WRAP = {
  Plain: (t) => t,
  Asserted: (t) => `(${t} as any)`,
  NonNull: (t) => `${t}!`,
};

module.exports = {
  rule: 'no-repeated-compound-target',
  domain: 5 * 2 * 3 * 3 * 3,
  traces: 3000,
  key: keyOf('op', 'inner', 'pos', 'ref', 'wrap'),
  code: (s) => {
    const op = OP[tag(s.op)];
    const inner = tag(s.inner) === 'SameOp' ? op : op === '+' ? '*' : '+';
    const [lhs, again] = REF[tag(s.ref)];
    const t = WRAP[tag(s.wrap)](again);
    const p = tag(s.pos);
    const rhs =
      p === 'TargetLeft'
        ? `${t} ${inner} b`
        : p === 'TargetRight'
          ? `b ${inner} ${t}`
          : `c ${inner} b`;
    return [
      'declare let a: any, b: any, c: any, o: any, k: string;',
      'export function f() {',
      `  ${lhs} ${op}= ${rhs};`,
      '}',
      '',
    ].join('\n');
  },
};
