const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const EXPR = {
  StrictEq: 'a === b',
  StrictNe: 'a !== b',
  LooseEq: 'a == b',
  LooseNe: 'a != b',
  Less: 'a < b',
  LessEq: 'a <= b',
  And: 'p && q',
  Plain: 'p',
};

module.exports = {
  rule: 'no-negated-comparison',
  domain: 8 * 3,
  traces: 300,
  key: keyOf('op', 'position'),
  code: (s) => {
    const neg = `!(${EXPR[tag(s.op)]})`;
    const stmt = {
      IfTest: `if (${neg}) use(true); return false;`,
      Return: `return ${neg};`,
      Argument: `use(${neg}); return false;`,
    }[tag(s.position)];
    return src(
      'declare function use(v: boolean): void;',
      'export function f(a: number, b: number, p: boolean, q: boolean): boolean {',
      `  ${stmt}`,
      '}',
    );
  },
};
