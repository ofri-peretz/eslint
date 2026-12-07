const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const NAME = {
  All: 'all',
  AllSettled: 'allSettled',
  Any: 'any',
  Race: 'race',
  OtherObject: 'all',
};
const ITEMS = {
  One: '[load()]',
  Two: '[load(), load()]',
  Empty: '[]',
  Spread: '[...pending]',
};

module.exports = {
  rule: 'no-single-promise-combinator',
  domain: 5 * 2 * 4,
  traces: 300,
  key: keyOf('method', 'spelling', 'items'),
  code: (s) => {
    const m = tag(s.method);
    const obj = m === 'OtherObject' ? 'Q' : 'Promise';
    const callee =
      tag(s.spelling) === 'Dot' ? `${obj}.${NAME[m]}` : `${obj}['${NAME[m]}']`;
    return [
      'declare function load(): Promise<number>;',
      'declare const pending: Promise<number>[];',
      'declare const Q: { all(xs: unknown[]): Promise<unknown> };',
      'export async function f() {',
      `  return ${callee}(${ITEMS[tag(s.items)]});`,
      '}',
      '',
    ].join('\n');
  },
};
