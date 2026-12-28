import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { iterationFallbackStyle } from './iteration-fallback-style';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('iteration-fallback-style', iterationFallbackStyle, {
  valid: [
    {
      name: 'accepts: plain',
      code: 'for (const a of b) {}',
    },
    {
      name: 'accepts: real default',
      code: 'for (const a of b ?? c) {}',
    },
    {
      name: 'accepts: and',
      code: 'for (const a of b && []) {}',
    },
    {
      name: 'accepts: guard by default',
      code: 'if (b) for (const a of b) {}',
    },
    {
      name: 'accepts: fallback: with else',
      code: 'if (b) { for (const a of b) {} } else {}',
      options: ['fallback'],
    },
    {
      name: 'accepts: fallback: two statements',
      code: 'if (b) { x(); for (const a of b) {} }',
      options: ['fallback'],
    },
    {
      name: 'accepts: fallback: other test',
      code: 'if (c) for (const a of b) {}',
      options: ['fallback'],
    },
    {
      name: 'accepts: fallback: not a loop',
      code: 'if (b) x();',
      options: ['fallback'],
    },
    {
      name: 'accepts: fallback: allowed',
      code: 'for (const a of b ?? []) {}',
      options: ['fallback'],
    },
  ],
  invalid: [
    {
      name: 'reports: nullish array',
      code: 'for (const a of b ?? []) {}',
      errors: [{ messageId: 'guard' }],
    },
    {
      name: 'reports: or object',
      code: 'for (const k in b || {}) {}',
      errors: [{ messageId: 'guard' }],
    },
    {
      name: 'reports: fallback: block',
      code: 'if (b) { for (const a of b) {} }',
      options: ['fallback'],
      errors: [{ messageId: 'fallback' }],
    },
    {
      name: 'reports: fallback: bare',
      code: 'if (b.c) for (const k in b.c) {}',
      options: ['fallback'],
      errors: [{ messageId: 'fallback' }],
    },
  ],
});
