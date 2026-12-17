import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferWhile } from '../rules/prefer-while';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-while', preferWhile, {
  valid: [
    { name: 'already while', code: 'while (i < n) { i++; }' },
    { name: 'classic for', code: 'for (let i = 0; i < n; i++) {}' },
    { name: 'no test', code: 'for (;;) {}' },
    { name: 'init only', code: 'for (let i = 0; i < n;) { i++; }' },
    { name: 'update only', code: 'for (; i < n; i++) {}' },
    { name: 'for of', code: 'for (const a of b) {}' },
  ],
  invalid: [
    {
      name: 'test only',
      code: 'for (; i < n;) { i++; }',
      output: 'while (i < n) { i++; }',
      errors: [{ messageId: 'preferWhile' }],
    },
    {
      name: 'a flag',
      code: 'for (; running;) { step(); }',
      output: 'while (running) { step(); }',
      errors: [{ messageId: 'preferWhile' }],
    },
    {
      name: 'body without braces',
      code: 'for (; a();) b();',
      output: 'while (a()) b();',
      errors: [{ messageId: 'preferWhile' }],
    },
    {
      name: 'spaces in the header',
      code: 'for ( ; x ; ) {}',
      output: 'while (x) {}',
      errors: [{ messageId: 'preferWhile' }],
    },
    {
      name: 'a comment in the header blocks the fix',
      code: 'for (; /* why */ x;) {}',
      output: null,
      errors: [{ messageId: 'preferWhile' }],
    },
  ],
});
