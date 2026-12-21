import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { arrowFunctionConvention } from './arrow-function-convention';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const E = (messageId: string, n = 1) =>
  Array.from({ length: n }, () => ({ messageId }));

ruleTester.run('arrow-function-convention', arrowFunctionConvention, {
  valid: [
    { name: 'accepts: x => x', code: 'const f = x => x' },
    { name: 'accepts: async x => x', code: 'const f = async x => x' },
    { name: 'accepts: () => 1', code: 'const f = () => 1' },
    { name: 'accepts: (a, b) => a', code: 'const f = (a, b) => a' },
    { name: 'accepts: (x: number) => x', code: 'const f = (x: number) => x' },
    { name: 'accepts: (x = 1) => x', code: 'const f = (x = 1) => x' },
    { name: 'accepts: (x?) => x', code: 'const f = (x?: number) => x' },
    { name: 'accepts: (x): number => x', code: 'const f = (x): number => x' },
    {
      name: 'accepts: <T>(x) => x',
      code: 'const f = <T,>(x) => x',
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: false } } },
    },
    {
      name: 'accepts: block with two statements',
      code: 'const f = x => { a(); return x; }',
    },
    {
      name: 'accepts: block returning nothing',
      code: 'const f = x => { return; }',
    },
    {
      name: 'accepts: block with a non-return statement',
      code: 'const f = x => { a(); }',
    },
    { name: 'accepts: empty block', code: 'const f = x => {}' },
    {
      name: 'accepts: (x) => x with parens required',
      code: 'const f = (x) => x',
      options: [{ requireParameterParentheses: true }],
    },
    {
      name: 'accepts: block with braces required',
      code: 'const f = x => { return x; }',
      options: [{ requireBodyBraces: true }],
    },
  ],
  invalid: [
    {
      name: 'reports: (x) => x',
      code: 'const f = (x) => x',
      output: null,
      errors: E('noParens'),
    },
    {
      name: 'reports: async (x) => x',
      code: 'const f = async (x) => x',
      errors: E('noParens'),
    },
    {
      name: 'reports: x => x with parens required',
      code: 'const f = x => x',
      options: [{ requireParameterParentheses: true }],
      errors: E('parens'),
    },
    {
      name: 'reports: async x => x with parens required',
      code: 'const f = async x => x',
      options: [{ requireParameterParentheses: true }],
      errors: E('parens'),
    },
    {
      name: 'reports: x => { return x; }',
      code: 'const f = x => { return x; }',
      errors: E('noBraces'),
    },
    {
      name: 'reports: x => x with braces required',
      code: 'const f = x => x',
      options: [{ requireBodyBraces: true }],
      errors: E('braces'),
    },
  ],
});
