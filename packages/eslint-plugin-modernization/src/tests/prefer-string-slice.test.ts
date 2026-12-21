import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferStringSlice } from '../rules/prefer-string-slice';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-string-slice', preferStringSlice, {
  valid: [
    { name: 'slice', code: 'str.slice(1, 3);' },
    { name: 'slice no arguments', code: 'str.slice();' },
    { name: 'computed access', code: 'str[substr](1);' },
    { name: 'bare function', code: 'substr(str, 1);' },
    { name: 'unrelated method', code: 'str.substring2(1);' },
  ],
  invalid: [
    {
      name: 'computed substr is reported without a fix',
      code: "str['substr'](1);",
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substr no arguments',
      code: 'str.substr();',
      output: 'str.slice();',
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substr start',
      code: 'str.substr(2);',
      output: 'str.slice(2);',
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substr negative start',
      code: 'str.substr(-2);',
      output: 'str.slice(-2);',
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substr zero start with length',
      code: 'str.substr(0, 4);',
      output: 'str.slice(0, 4);',
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substr start and length is not rewritten',
      code: 'str.substr(1, 4);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substr non literal start and length',
      code: 'str.substr(a, b);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substring literals',
      code: 'str.substring(1, 3);',
      output: 'str.slice(1, 3);',
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substring swapped literals is not rewritten',
      code: 'str.substring(3, 1);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substring one literal',
      code: 'str.substring(2);',
      output: 'str.slice(2);',
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substring negative is not rewritten',
      code: 'str.substring(-2);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'substring variable is not rewritten',
      code: 'str.substring(a);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
  ],
});
