import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayIndexOf } from '../rules/prefer-array-index-of';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2025,
    sourceType: 'module',
  },
});

ruleTester.run('prefer-array-index-of', preferArrayIndexOf, {
  valid: [
    { name: 'indexOf already', code: 'const i = xs.indexOf(v);' },
    { name: 'loose equality', code: 'const i = xs.findIndex((x) => x == v);' },
    { name: 'inequality', code: 'const i = xs.findIndex((x) => x !== v);' },
    {
      name: 'property comparison',
      code: 'const i = xs.findIndex((x) => x.id === v);',
    },
    {
      name: 'value mentions the parameter',
      code: 'const i = xs.findIndex((x) => x === x.parent);',
    },
    {
      name: 'parameter compared to itself',
      code: 'const i = xs.findIndex((x) => x === x);',
    },
    {
      name: 'comparing to undefined (sparse arrays)',
      code: 'const i = xs.findIndex((x) => x === undefined);',
    },
    {
      name: 'comparing to void 0',
      code: 'const i = xs.findIndex((x) => x === void 0);',
    },
    {
      name: 'two parameters',
      code: 'const i = xs.findIndex((x, j) => x === j);',
    },
    {
      name: 'destructured parameter',
      code: 'const i = xs.findIndex(({ a }) => a === v);',
    },
    { name: 'non-inline callback', code: 'const i = xs.findIndex(isMatch);' },
    {
      name: 'extra thisArg',
      code: 'const i = xs.findIndex((x) => x === v, ctx);',
    },
    {
      name: 'body with statements',
      code: 'const i = xs.findIndex((x) => { log(x); return x === v; });',
    },
    { name: 'find, not findIndex', code: 'const i = xs.find((x) => x === v);' },
    {
      name: 'optional call',
      code: 'const i = xs.findIndex?.((x) => x === v);',
    },
  ],
  invalid: [
    {
      name: 'value deletes a property',
      code: 'const i = xs.findIndex((x) => x === delete o.a);',
      output: null,
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'value hides a call in a literal',
      code: 'const i = xs.findIndex((x) => x === [g()][0]);',
      output: null,
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'value on the right',
      code: 'const i = xs.findIndex((x) => x === v);',
      output: 'const i = xs.indexOf(v);',
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'value on the left',
      code: 'const i = xs.findIndex((x) => v === x);',
      output: 'const i = xs.indexOf(v);',
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'literal value',
      code: 'const i = xs.findIndex((x) => x === 3);',
      output: 'const i = xs.indexOf(3);',
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'member value',
      code: 'const i = xs.findIndex((x) => x === this.target);',
      output: 'const i = xs.indexOf(this.target);',
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'function expression',
      code: 'const i = xs.findIndex(function (x) { return x === v; });',
      output: 'const i = xs.indexOf(v);',
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'findLastIndex',
      code: 'const i = xs.findLastIndex((x) => x === v);',
      output: 'const i = xs.lastIndexOf(v);',
      errors: [{ messageId: 'preferIndexOf' }],
    },
    {
      name: 'call value is reported but not fixed',
      code: 'const i = xs.findIndex((x) => x === next());',
      output: null,
      errors: [{ messageId: 'preferIndexOf' }],
    },
  ],
});
