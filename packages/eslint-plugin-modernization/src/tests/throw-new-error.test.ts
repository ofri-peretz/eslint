import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { throwNewError } from '../rules/throw-new-error';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('throw-new-error', throwNewError, {
  valid: [
    { name: 'with new', code: "throw new Error('x');" },
    { name: 'with new TypeError', code: "throw new TypeError('x');" },
    { name: 'rethrow variable', code: 'throw error;' },
    { name: 'custom factory', code: "throw createError('x');" },
    { name: 'member call', code: "throw errors.Error('x');" },
    { name: 'not a built-in name', code: "throw MyError('x');" },
    { name: 'non throw call', code: "const e = Error('x');" },
  ],
  invalid: [
    {
      name: 'Error',
      code: "throw Error('x');",
      output: "throw new Error('x');",
      errors: [{ messageId: 'throwNewError' }],
    },
    {
      name: 'TypeError',
      code: "throw TypeError('x');",
      output: "throw new TypeError('x');",
      errors: [{ messageId: 'throwNewError' }],
    },
    {
      name: 'RangeError no args',
      code: 'throw RangeError();',
      output: 'throw new RangeError();',
      errors: [{ messageId: 'throwNewError' }],
    },
    {
      name: 'AggregateError',
      code: "throw AggregateError([], 'x');",
      output: "throw new AggregateError([], 'x');",
      errors: [{ messageId: 'throwNewError' }],
    },
    {
      name: 'inside function',
      code: "function f() { throw SyntaxError('x'); }",
      output: "function f() { throw new SyntaxError('x'); }",
      errors: [{ messageId: 'throwNewError' }],
    },
  ],
});
