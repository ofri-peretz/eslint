import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { commaSpacing } from './comma-spacing';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const before = { messageId: 'before' as const };
const after = { messageId: 'after' as const };

ruleTester.run('comma-spacing', commaSpacing, {
  valid: [
    { name: 'accepts: normal list', code: 'f(a, b);' },
    { name: 'accepts: trailing before paren', code: 'f(a,);' },
    { name: 'accepts: trailing before bracket', code: 'x = [a,];' },
    { name: 'accepts: trailing before brace', code: 'x = {a,};' },
    {
      name: 'accepts: trailing before angle',
      code: 'const f = <T,>(x: T) => x;',
    },
    {
      name: 'accepts: array holes',
      code: 'x = [, a]; y = [a, , b]; z = [a,, b];',
    },
    { name: 'accepts: line breaks', code: 'f(a\n, b,\n  c);' },
    {
      name: 'accepts: commas in strings and templates',
      code: "x = 'a ,b' + `c ,d` + /e ,f/;",
    },
    { name: 'accepts: comment then space', code: 'f(a, /* b */ c);' },
    {
      name: 'accepts: alignment allowed',
      code: 'f(a,   b);',
      options: [{ allowAlignment: true }],
    },
  ],
  invalid: [
    {
      name: 'reports: space before',
      code: 'f(a , b);',
      output: 'f(a, b);',
      errors: [before],
    },
    {
      name: 'reports: no space after',
      code: 'f(a,b);',
      output: 'f(a, b);',
      errors: [after],
    },
    {
      name: 'reports: two spaces after',
      code: 'f(a,  b);',
      output: 'f(a, b);',
      errors: [after],
    },
    {
      name: 'reports: tab despite alignment',
      code: 'f(a,\tb);',
      output: 'f(a, b);',
      options: [{ allowAlignment: true }],
      errors: [after],
    },
    {
      name: 'reports: space before despite alignment',
      code: 'f(a  , b);',
      output: 'f(a, b);',
      options: [{ allowAlignment: true }],
      errors: [before],
    },
    {
      name: 'reports: comment glued to comma',
      code: 'f(a,/* b */ c);',
      output: 'f(a, /* b */ c);',
      errors: [after],
    },
  ],
});
