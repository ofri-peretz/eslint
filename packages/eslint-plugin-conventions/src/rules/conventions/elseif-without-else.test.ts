import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { elseifWithoutElse } from './elseif-without-else';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('elseif-without-else', elseifWithoutElse, {
  valid: [
    { name: 'accepts: lone if', code: 'if (a) b();' },
    { name: 'accepts: if else', code: 'if (a) b(); else c();' },
    {
      name: 'accepts: if else if else',
      code: 'if (a) b(); else if (c) d(); else e();',
    },
    {
      name: 'accepts: nested if inside the else block',
      code: 'if (a) b(); else { if (c) d(); }',
    },
    { name: 'accepts: if inside the consequent', code: 'if (a) if (b) c();' },
  ],
  invalid: [
    {
      name: 'reports: if else if',
      code: 'if (a) b(); else if (c) d();',
      errors: [{ messageId: 'missingElse' }],
    },
    {
      name: 'reports: long chain once, at the last link',
      code: 'if (a) b(); else if (c) d(); else if (e) f();',
      errors: [{ messageId: 'missingElse', column: 35 }],
    },
    {
      name: 'reports: else-if nested in a block',
      code: 'function f() { if (a) b(); else if (c) d(); }',
      errors: [{ messageId: 'missingElse' }],
    },
  ],
});
