const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const ENTRY = {
  Letter: "'a'",
  One: '1',
  Zero: '0',
  NegZero: '-0',
  NaNValue: 'NaN',
  Undef: 'undefined',
  Hole: '',
  Fresh: '{}',
  CallValue: 'next()',
  Path: 'foo.bar',
  ConstOne: 'ONE',
  SumOne: '1 + 0',
};

module.exports = {
  rule: 'no-duplicate-set-entry',
  domain: 12 * 12 * 3,
  traces: 12000,
  key: keyOf('first', 'second', 'ctor'),
  code: (s) => {
    const a = ENTRY[tag(s.first)];
    const b = ENTRY[tag(s.second)];
    // A trailing hole needs its own comma: `[x, ,]` is two entries, `[x, ]` one.
    const list = `[${a}, ${b}${b === '' ? ',' : ''}]`;
    const ctor = tag(s.ctor);
    return [
      'declare const foo: { bar: number };',
      'declare function next(): number;',
      'const ONE = 1;',
      'export function f() {',
      ctor === 'ShadowedSet' ? '  const Set = Array;' : '',
      `  return ${ctor === 'NoNew' ? '' : 'new '}Set(${list});`,
      '}',
      '',
    ].join('\n');
  },
};
