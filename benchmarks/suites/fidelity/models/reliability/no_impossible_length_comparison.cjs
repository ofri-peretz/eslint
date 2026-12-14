const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OP = { Lt: '<', Le: '<=', Gt: '>', Ge: '>=', Eq: '===', Ne: '!==' };
const LITERAL = { Neg: '-1', Zero: '0', Pos: '1' };
const NAME = { Neg: 'NEG', Zero: 'ZERO', Pos: 'POS' };
// [receiver, property]
const TARGET = {
  Length: ['arr', 'length'],
  Size: ['set', 'size'],
  ThisSize: ['this', 'size'],
  OptionalLength: ['maybe?', 'length'],
  ParenOptional: ['(holder?.items)', 'length'],
  ObjectLiteral: ['obj', 'length'],
  Count: ['box', 'count'],
};

module.exports = {
  rule: 'no-impossible-length-comparison',
  domain: 6 * 3 * 2 * 7 * 3 * 2,
  traces: 15000,
  key: keyOf('op', 'value', 'side', 'target', 'form', 'guard'),
  code: (s) => {
    const [recv, prop] = TARGET[tag(s.target)];
    const form = tag(s.form);
    let t = `${recv}.${prop}`;
    let v = (form === 'ConstName' ? NAME : LITERAL)[tag(s.value)];
    if (form === 'Asserted') t = `(${t} as number)`;
    const o = OP[tag(s.op)];
    let cmp = tag(s.side) === 'LenLeft' ? `${t} ${o} ${v}` : `${v} ${o} ${t}`;
    if (tag(s.guard) === 'WidthBeside') cmp = `${recv}.width && ${cmp}`;
    return [
      'declare const arr: number[], set: Set<number>, maybe: number[] | undefined;',
      'declare const holder: { items: number[] } | undefined;',
      'declare const box: { count: number };',
      'const obj = { length: 1 };',
      'const NEG = -1, ZERO = 0, POS = 1;',
      'export class C {',
      '  size = 0;',
      '  m() {',
      `    return ${cmp};`,
      '  }',
      '}',
      '',
    ].join('\n');
  },
};
