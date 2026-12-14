const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SUBJECT = {
  StrLit: "'abc'",
  ConstStr: 'T',
  StringCall: 'String(u)',
  TypedParam: 'p',
  Unknown: 'u',
};
const ACCESS = {
  Index0: (s) => `${s}[0]`,
  IndexVar: (s) => `${s}[i]`,
  At: (s) => `${s}.at(0)`,
  CharAt: (s) => `${s}.charAt(0)`,
};
const OTHER = { One: "'a'", Two: "'ab'", Empty: "''", Tpl: '`ab`', Num: '1' };
const OP = { StrictEq: '===', LooseNe: '!=', Less: '<' };

module.exports = {
  rule: 'no-impossible-char-comparison',
  domain: 4 * 5 * 5 * 3 * 2,
  traces: 12000,
  key: keyOf('access', 'subject', 'other', 'op', 'side'),
  code: (s) => {
    const a = ACCESS[tag(s.access)](SUBJECT[tag(s.subject)]);
    const o = OTHER[tag(s.other)];
    const op = OP[tag(s.op)];
    const expr = tag(s.side) === 'Left' ? `${a} ${op} ${o}` : `${o} ${op} ${a}`;
    return [
      'declare const u: any;',
      'declare const i: number;',
      "const T = 'abc';",
      'export function f(p: string) {',
      `  return ${expr};`,
      '}',
      '',
    ].join('\n');
  },
};
