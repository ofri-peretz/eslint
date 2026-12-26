const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

// [declaration line, expression text]
const OPERAND = {
  Integer: ['', '3'],
  ExactFraction: ['', '0.5'],
  InexactDecimal: ['', '0.3'],
  InexactQuotient: ['', '1 / 3'],
  ExactQuotient: ['', '3 / 2'],
  InexactSum: ['', '0.1 + 0.2'],
  IntegerSum: ['', '1.5 + 1.5'],
  NegatedInexact: ['', '-0.3'],
  CastInexact: ['', '(0.3 as number)'],
  ConstInexact: ['const bound = 0.3;', 'bound'],
  ConstInteger: ['const bound = 3;', 'bound'],
  LetInexact: ['let bound = 0.3;', 'bound'],
};

const CONTEXT = {
  Strict: (v) => `export const r = x === ${v};`,
  NotStrict: (v) => `export const r = x !== ${v};`,
  Loose: (v) => `export const r = x == ${v};`,
  Less: (v) => `export const r = x < ${v};`,
  SwitchCase: (v) => `switch (x) { case ${v}: break; }`,
  RangeSame: (v) => `export const r = x <= ${v} && x >= ${v};`,
  RangeDifferent: (v) => `export const r = x <= ${v} && x >= ${v} + 1;`,
  ExpectToBe: (v) => `expect(x).toBe(${v});`,
  ExpectToBeCloseTo: (v) => `expect(x).toBeCloseTo(${v});`,
};

module.exports = {
  rule: 'no-float-equality',
  domain: 12 * 9,
  traces: 2500,
  key: keyOf('operand', 'context'),
  code: (s) => {
    const [decl, value] = OPERAND[tag(s.operand)];
    return [
      'declare const x: number;',
      decl,
      CONTEXT[tag(s.context)](value),
      '',
    ]
      .filter((l, i) => i !== 1 || l)
      .join('\n');
  },
};
