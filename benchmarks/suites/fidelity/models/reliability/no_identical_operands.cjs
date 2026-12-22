const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const EXPR = {
  SameMemberEq: 'a.x === a.x',
  DifferentMemberEq: 'a.x === b.x',
  NanTest: 'n !== n',
  ConvertedNanTest: '+n !== +n',
  ConvertedMemberEq: '+a.x !== +a.x',
  CallSides: 'next() === next()',
  SameLogical: 'a.ok && a.ok',
  SameMinus: 'a.n - a.n',
  SamePlus: 'a.s + a.s',
};

module.exports = {
  rule: 'no-identical-operands',
  domain: 9 * 2,
  traces: 200,
  key: keyOf('shape', 'host'),
  code: (s) => {
    const e = EXPR[tag(s.shape)];
    const body =
      tag(s.host) === 'IfTest'
        ? `  if (${e}) {\n    done();\n  }\n  return 0;`
        : `  return ${e};`;
    return `declare function next(): number;\ndeclare function done(): void;\nexport function check(a: any, b: any, n: number) {\n${body}\n}\n`;
  },
};
