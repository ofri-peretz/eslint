import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayLastMethods } from '../rules/prefer-array-last-methods';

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

ruleTester.run('prefer-array-last-methods', preferArrayLastMethods, {
  valid: [
    {
      name: 'toReversed with an argument',
      code: '[1, 2].toReversed(a).find(f);',
    },
    { name: 'reverse of a non-fresh array', code: 'foo().reverse().find(f);' },
    {
      name: 'find with extra arguments',
      code: '[1, 2].toReversed().find(f, a, b);',
    },
    { name: 'findLast already', code: 'const a = xs.findLast(f);' },
    { name: 'reduceRight already', code: 'const a = xs.reduceRight(f, 0);' },
    {
      name: 'reverse of a shared array (mutation is the point)',
      code: 'const a = xs.reverse().find(f);',
    },
    {
      name: 'reverse of a named const array',
      code: 'const ys = [1];\nconst a = ys.reverse().find(f);',
    },
    {
      name: 'findIndex after toReversed',
      code: 'const a = xs.toReversed().findIndex(f);',
    },
    {
      name: 'indexOf after toReversed',
      code: 'const a = xs.toReversed().indexOf(v);',
    },
    {
      name: 'filter after toReversed',
      code: 'const a = xs.toReversed().filter(f);',
    },
    {
      name: 'toReversed with no call after',
      code: 'const a = xs.toReversed();',
    },
    {
      name: 'reduce with a three parameter reducer',
      code: 'const a = xs.toReversed().reduce((p, c, i) => p + i, 0);',
    },
    {
      name: 'reduce with a non-inline reducer',
      code: 'const a = xs.toReversed().reduce(sum, 0);',
    },
    {
      name: 'optional chain on find',
      code: 'const a = xs.toReversed()?.find(f);',
    },
    {
      name: 'find with no callback',
      code: 'const a = xs.toReversed().find();',
    },
  ],
  invalid: [
    {
      name: 'toReversed().find',
      code: 'const a = xs.toReversed().find(f);',
      output: 'const a = xs.findLast(f);',
      errors: [{ messageId: 'preferLast' }],
    },
    {
      name: 'toReversed().find with inline callback',
      code: 'const a = xs.toReversed().find((x) => x > 1);',
      output: 'const a = xs.findLast((x) => x > 1);',
      errors: [{ messageId: 'preferLast' }],
    },
    {
      name: 'toReversed().reduce',
      code: 'const a = xs.toReversed().reduce((p, c) => p + c, 0);',
      output: 'const a = xs.reduceRight((p, c) => p + c, 0);',
      errors: [{ messageId: 'preferLast' }],
    },
    {
      name: 'reverse on an array literal',
      code: 'const a = [1, 2, 3].reverse().find(f);',
      output: 'const a = [1, 2, 3].findLast(f);',
      errors: [{ messageId: 'preferLast' }],
    },
    {
      name: 'reverse on a slice',
      code: 'const a = xs.slice().reverse().find(f);',
      output: 'const a = xs.slice().findLast(f);',
      errors: [{ messageId: 'preferLast' }],
    },
    {
      name: 'reverse on a map result',
      code: 'const a = xs.map(g).reverse().find(f);',
      output: 'const a = xs.map(g).findLast(f);',
      errors: [{ messageId: 'preferLast' }],
    },
    {
      name: 'reverse on Array.from',
      code: 'const a = Array.from(s).reverse().find(f);',
      output: 'const a = Array.from(s).findLast(f);',
      errors: [{ messageId: 'preferLast' }],
    },
    {
      name: 'comment blocks the fix',
      code: 'const a = xs.toReversed(/* c */).find(f);',
      output: null,
      errors: [{ messageId: 'preferLast' }],
    },
  ],
});
