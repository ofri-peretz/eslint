import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferMathTrunc } from '../rules/prefer-math-trunc';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-math-trunc', preferMathTrunc, {
  valid: [
    { name: 'Math.trunc', code: 'const a = Math.trunc(x);' },
    { name: 'or with nonzero', code: 'const a = x | 1;' },
    { name: 'and with zero', code: 'const a = x & 0;' },
    { name: 'unsigned shift', code: 'const a = x >>> 0;' },
    { name: 'single tilde', code: 'const a = ~x;' },
    { name: 'zero on the left', code: 'const a = 0 | x;' },
    { name: 'bigint zero', code: 'const a = x | 0n;' },
    { name: 'indexOf idiom', code: 'const found = !!~str.indexOf(a);' },
  ],
  invalid: [
    {
      name: 'or zero',
      code: 'const a = x | 0;',
      output: null,
      errors: [
        {
          messageId: 'preferMathTrunc',
          suggestions: [
            { messageId: 'useTrunc', output: 'const a = Math.trunc(x);' },
          ],
        },
      ],
    },
    {
      name: 'shift right zero',
      code: 'const a = x >> 0;',
      output: null,
      errors: [
        {
          messageId: 'preferMathTrunc',
          suggestions: [
            { messageId: 'useTrunc', output: 'const a = Math.trunc(x);' },
          ],
        },
      ],
    },
    {
      name: 'shift left zero',
      code: 'const a = x << 0;',
      output: null,
      errors: [
        {
          messageId: 'preferMathTrunc',
          suggestions: [
            { messageId: 'useTrunc', output: 'const a = Math.trunc(x);' },
          ],
        },
      ],
    },
    {
      name: 'xor zero',
      code: 'const a = x ^ 0;',
      output: null,
      errors: [
        {
          messageId: 'preferMathTrunc',
          suggestions: [
            { messageId: 'useTrunc', output: 'const a = Math.trunc(x);' },
          ],
        },
      ],
    },
    {
      name: 'double tilde',
      code: 'const a = ~~x;',
      output: null,
      errors: [
        {
          messageId: 'preferMathTrunc',
          suggestions: [
            { messageId: 'useTrunc', output: 'const a = Math.trunc(x);' },
          ],
        },
      ],
    },
    {
      name: 'expression operand',
      code: 'const a = (b / c) | 0;',
      output: null,
      errors: [
        {
          messageId: 'preferMathTrunc',
          suggestions: [
            { messageId: 'useTrunc', output: 'const a = Math.trunc(b / c);' },
          ],
        },
      ],
    },
    {
      name: 'sequence operand has no suggestion',
      code: 'const a = (b, c) | 0;',
      output: null,
      errors: [{ messageId: 'preferMathTrunc', suggestions: [] }],
    },
  ],
});
