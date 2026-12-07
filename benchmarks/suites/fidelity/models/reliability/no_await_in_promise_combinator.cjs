const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OBJECT = { OtherObject: 'Q' };
const NAME = {
  All: 'all',
  AllSettled: 'allSettled',
  Any: 'any',
  Race: 'race',
  OtherObject: 'all',
};
const ELEMENT = {
  AwaitDirect: 'await load()',
  AwaitParen: '(await load())',
  PlainPromise: 'load()',
  AwaitInCallback: '(async () => await load())()',
};

module.exports = {
  rule: 'no-await-in-promise-combinator',
  domain: 5 * 2 * 4 * 2,
  traces: 600,
  key: keyOf('method', 'spelling', 'element', 'arg'),
  code: (s) => {
    const m = tag(s.method);
    const callee =
      tag(s.spelling) === 'Dot'
        ? `${OBJECT[m] ?? 'Promise'}.${NAME[m]}`
        : `${OBJECT[m] ?? 'Promise'}['${NAME[m]}']`;
    const items = `[${ELEMENT[tag(s.element)]}, other()]`;
    const body =
      tag(s.arg) === 'Literal'
        ? `  return ${callee}(${items});`
        : `  const pending = ${items};\n  return ${callee}(pending);`;
    return [
      'declare function load(): Promise<number>;',
      'declare function other(): Promise<number>;',
      'declare const Q: { all(xs: unknown[]): Promise<unknown> };',
      'export async function f() {',
      body,
      '}',
      '',
    ].join('\n');
  },
};
