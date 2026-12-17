import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferPromiseShorthand } from '../rules/prefer-promise-shorthand';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-promise-shorthand', preferPromiseShorthand, {
  valid: [
    { name: 'already shorthand', code: 'Promise.resolve(x);' },
    {
      name: 'resolve passed on',
      code: 'new Promise(resolve => setTimeout(resolve, 1));',
    },
    { name: 'two arguments', code: 'new Promise(resolve => resolve(a, b));' },
    {
      name: 'other work in the executor',
      code: 'new Promise(resolve => { log(); resolve(1); });',
    },
    {
      name: 'argument uses the resolver',
      code: 'new Promise(resolve => resolve(resolve));',
    },
    { name: 'an unrelated call', code: 'new Promise(resolve => other(1));' },
    {
      name: 'async executor',
      code: 'new Promise(async resolve => resolve(1));',
    },
    { name: 'not Promise', code: 'new Thenable(resolve => resolve(1));' },
    { name: 'executor is not inline', code: 'new Promise(executor);' },
    { name: 'no executor', code: 'new Promise();' },
    {
      name: 'a spread argument',
      code: 'new Promise(resolve => resolve(...a));',
    },
  ],
  invalid: [
    {
      name: 'a destructured second parameter',
      code: 'new Promise((resolve, { x }) => resolve(1));',
      errors: [
        {
          messageId: 'preferShorthand',
          suggestions: [
            { messageId: 'useShorthand', output: 'Promise.resolve(1);' },
          ],
        },
      ],
    },
    {
      name: 'resolve',
      code: 'new Promise(resolve => resolve(x));',
      errors: [
        {
          messageId: 'preferShorthand',
          suggestions: [
            { messageId: 'useShorthand', output: 'Promise.resolve(x);' },
          ],
        },
      ],
    },
    {
      name: 'reject in a block',
      code: 'new Promise((_, reject) => { reject(err); });',
      errors: [
        {
          messageId: 'preferShorthand',
          suggestions: [
            { messageId: 'useShorthand', output: 'Promise.reject(err);' },
          ],
        },
      ],
    },
    {
      name: 'function expression',
      code: 'new Promise(function (resolve) { resolve(1); });',
      errors: [
        {
          messageId: 'preferShorthand',
          suggestions: [
            { messageId: 'useShorthand', output: 'Promise.resolve(1);' },
          ],
        },
      ],
    },
  ],
});
