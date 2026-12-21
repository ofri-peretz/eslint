import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noNewArray } from '../rules/no-new-array';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-new-array', noNewArray, {
  valid: [
    { name: 'no arguments', code: 'const a = new Array();' },
    { name: 'two arguments', code: 'const a = new Array(1, 2);' },
    { name: 'spread argument', code: 'const a = new Array(...b);' },
    { name: 'literal', code: 'const a = [1];' },
    { name: 'Array.from', code: 'const a = Array.from({ length: 3 });' },
    { name: 'call without new', code: 'const a = Array(3);' },
    { name: 'other constructor', code: 'const a = new Set(3);' },
    { name: 'member constructor', code: 'const a = new foo.Array(3);' },
  ],
  invalid: [
    {
      name: 'template literal is a string, not a length',
      code: 'const a = new Array(`x`);',
      output: 'const a = [`x`];',
      errors: [{ messageId: 'noNewArray' }],
    },
    {
      name: 'number literal',
      code: 'const a = new Array(3);',
      output: null,
      errors: [
        {
          messageId: 'noNewArray',
          suggestions: [
            {
              messageId: 'useFrom',
              output: 'const a = Array.from({ length: 3 });',
            },
          ],
        },
      ],
    },
    {
      name: 'identifier',
      code: 'const a = new Array(n);',
      output: null,
      errors: [
        {
          messageId: 'noNewArray',
          suggestions: [
            { messageId: 'useLiteral', output: 'const a = [n];' },
            {
              messageId: 'useFrom',
              output: 'const a = Array.from({ length: n });',
            },
          ],
        },
      ],
    },
    {
      name: 'string literal is fixed',
      code: "const a = new Array('x');",
      output: "const a = ['x'];",
      errors: [{ messageId: 'noNewArray' }],
    },
    {
      name: 'expression',
      code: 'const a = new Array(n + 1);',
      output: null,
      errors: [
        {
          messageId: 'noNewArray',
          suggestions: [
            { messageId: 'useLiteral', output: 'const a = [n + 1];' },
            {
              messageId: 'useFrom',
              output: 'const a = Array.from({ length: n + 1 });',
            },
          ],
        },
      ],
    },
  ],
});
