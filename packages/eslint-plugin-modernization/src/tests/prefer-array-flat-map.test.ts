import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFlatMap } from '../rules/prefer-array-flat-map';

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

ruleTester.run('prefer-array-flat-map', preferArrayFlatMap, {
  valid: [
    { name: 'flatMap already', code: 'const a = xs.flatMap(f);' },
    { name: 'map without flat', code: 'const a = xs.map(f);' },
    { name: 'flat without map', code: 'const a = xs.flat();' },
    { name: 'flat to depth two', code: 'const a = xs.map(f).flat(2);' },
    { name: 'flat to Infinity', code: 'const a = xs.map(f).flat(Infinity);' },
    {
      name: 'flat with a variable depth',
      code: 'const a = xs.map(f).flat(depth);',
    },
    {
      name: 'flat with two arguments',
      code: 'const a = xs.map(f).flat(1, 2);',
    },
    { name: 'map with no callback', code: 'const a = xs.map().flat();' },
    { name: 'filter then flat', code: 'const a = xs.filter(f).flat();' },
    { name: 'optional flat call', code: 'const a = xs.map(f).flat?.();' },
    { name: 'optional map call', code: 'const a = xs.map?.(f).flat();' },
    {
      name: 'React.Children.map',
      code: 'const a = React.Children.map(children, f).flat();',
    },
    {
      name: 'bare Children.map',
      code: 'const a = Children.map(children, f).flat();',
    },
    {
      name: 'a map with a spread argument',
      code: 'const a = xs.map(...args).flat();',
    },
  ],
  invalid: [
    {
      name: 'map then flat',
      code: 'const a = xs.map(f).flat();',
      output: 'const a = xs.flatMap(f);',
      errors: [{ messageId: 'preferFlatMap' }],
    },
    {
      name: 'map then flat(1)',
      code: 'const a = xs.map(f).flat(1);',
      output: 'const a = xs.flatMap(f);',
      errors: [{ messageId: 'preferFlatMap' }],
    },
    {
      name: 'inline callback',
      code: 'const a = xs.map((x) => [x, x]).flat();',
      output: 'const a = xs.flatMap((x) => [x, x]);',
      errors: [{ messageId: 'preferFlatMap' }],
    },
    {
      name: 'thisArg is kept',
      code: 'const a = xs.map(f, ctx).flat();',
      output: 'const a = xs.flatMap(f, ctx);',
      errors: [{ messageId: 'preferFlatMap' }],
    },
    {
      name: 'chain continues',
      code: 'const a = xs.map(f).flat().length;',
      output: 'const a = xs.flatMap(f).length;',
      errors: [{ messageId: 'preferFlatMap' }],
    },
    {
      name: 'parenthesized receiver is kept',
      code: 'const a = (xs || ys).map(f).flat();',
      output: 'const a = (xs || ys).flatMap(f);',
      errors: [{ messageId: 'preferFlatMap' }],
    },
    {
      name: 'comment between blocks the fix',
      code: 'const a = xs.map(f) /* c */.flat();',
      output: null,
      errors: [{ messageId: 'preferFlatMap' }],
    },
  ],
});
