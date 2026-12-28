import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { emptyBraceSpaces } from './empty-brace-spaces';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('empty-brace-spaces', emptyBraceSpaces, {
  valid: [
    {
      name: 'accepts: empty object',
      code: 'const a = {};',
    },
    {
      name: 'accepts: empty block',
      code: 'if (a) {}',
    },
    {
      name: 'accepts: empty class',
      code: 'class A {}',
    },
    {
      name: 'accepts: comment inside',
      code: 'if (a) { /* why */ }',
    },
    {
      name: 'accepts: object with a member',
      code: 'const a = { b };',
    },
    {
      name: 'accepts: block with a statement',
      code: 'function f() { return 1; }',
    },
    {
      name: 'accepts: pattern is out of scope',
      code: 'const {   } = a;',
    },
  ],
  invalid: [
    {
      name: 'reports: object',
      code: 'const a = {   };',
      output: 'const a = {};',
      errors: [{ messageId: 'spaces' }],
    },
    {
      name: 'reports: block',
      code: 'if (a) { }',
      output: 'if (a) {}',
      errors: [{ messageId: 'spaces' }],
    },
    {
      name: 'reports: class body',
      code: 'class A {\n}',
      output: 'class A {}',
      errors: [{ messageId: 'spaces' }],
    },
    {
      name: 'reports: static block',
      code: 'class A { static { } }',
      output: 'class A { static {} }',
      errors: [{ messageId: 'spaces' }],
    },
  ],
});
