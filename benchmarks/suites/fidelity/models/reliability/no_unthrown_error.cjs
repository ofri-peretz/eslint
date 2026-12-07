const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LINE = {
  NewError: "new Error('bad input');",
  NewException: "new NotFoundException('missing');",
  MemberError: "new errors.ValidationError('bad');",
  Thrown: "throw new Error('bad input');",
  Assigned: "const e = new Error('bad input');\n    report(e);",
  Passed: "report(new Error('bad input'));",
  OtherClass: "new Widget('x');",
};

const PRELUDE = [
  'declare class NotFoundException { constructor(m: string) }',
  'declare class Widget { constructor(m: string) }',
  'declare const errors: { ValidationError: new (m: string) => Error };',
  'declare function report(e: Error): void;',
];

module.exports = {
  rule: 'no-unthrown-error',
  domain: 7,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    `${PRELUDE.join('\n')}\nexport function check(input: string) {\n  if (!input) {\n    ${LINE[tag(s.shape)]}\n  }\n  return input;\n}\n`,
};
