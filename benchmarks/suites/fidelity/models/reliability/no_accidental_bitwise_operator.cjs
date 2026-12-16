const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OP = { BitAnd: '&', BitOr: '|', OrAssign: '|=', BitXor: '^' };
const RIGHT = {
  OwnMember: 'x.p',
  OtherMember: 'y.p',
  ObjLit: '{}',
  ArrLit: '[]',
  StrLit: "'a'",
  BoolLit: 'true',
  TplLit: '`a`',
  ArrowFn: '(() => 1)',
  NumLit: '4',
  Ident: 'y',
};

module.exports = {
  rule: 'no-accidental-bitwise-operator',
  domain: 4 * 10,
  traces: 1500,
  key: keyOf('op', 'right'),
  code: (s) => {
    const op = OP[tag(s.op)];
    const right = RIGHT[tag(s.right)];
    const stmt =
      op === '|=' ? `x |= ${right};` : `export const r = x ${op} ${right};`;
    return ['declare let x: any;', 'declare const y: any;', stmt, ''].join(
      '\n',
    );
  },
};
