import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFlat } from '../rules/prefer-array-flat';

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

ruleTester.run('prefer-array-flat', preferArrayFlat, {
  valid: [
    {
      name: 'reducer with one parameter',
      code: 'xs.reduce((a) => a.concat(), []);',
    },
    {
      name: 'reducer with a destructured item',
      code: 'xs.reduce((a, [b]) => a.concat(b), []);',
    },
    {
      name: 'reducer with a destructured accumulator',
      code: 'xs.reduce(([a], b) => a.concat(b), []);',
    },
    { name: 'apply of another method', code: '[].push.apply([], [1]);' },
    {
      name: 'optional receiver is left alone',
      code: 'const a = xs?.flatMap((x) => x);',
    },
    { name: 'identity flat already', code: 'const a = xs.flat();' },
    {
      name: 'flatMap that transforms',
      code: 'const a = xs.flatMap((x) => [x, x]);',
    },
    {
      name: 'flatMap with a different return',
      code: 'const a = xs.flatMap((x) => x.items);',
    },
    {
      name: 'flatMap with a destructured param',
      code: 'const a = xs.flatMap(({ a }) => a);',
    },
    {
      name: 'flatMap with a named function reference',
      code: 'const a = xs.flatMap(identity);',
    },
    {
      name: 'reduce without an initial value',
      code: 'const a = xs.reduce((a, b) => a.concat(b));',
    },
    {
      name: 'reduce starting from a non-empty array',
      code: 'const a = xs.reduce((a, b) => a.concat(b), [0]);',
    },
    {
      name: 'reduce that concatenates in the other order',
      code: 'const a = xs.reduce((a, b) => b.concat(a), []);',
    },
    {
      name: 'reduce that sums',
      code: 'const a = xs.reduce((a, b) => a + b, 0);',
    },
    {
      name: 'concat on a non-empty array',
      code: 'const a = [1].concat(...xs);',
    },
    { name: 'concat with plain arguments', code: 'const a = [].concat(a, b);' },
    {
      name: 'concat with two spreads',
      code: 'const a = [].concat(...a, ...b);',
    },
    {
      name: 'optional flatMap call',
      code: 'const a = xs.flatMap?.((x) => x);',
    },
    {
      name: 'optional member flatMap',
      code: 'const a = xs?.flatMap((x) => x);',
    },
    {
      name: 'flatMap with an async callback',
      code: 'const a = xs.flatMap(async (x) => x);',
    },
    {
      name: 'apply with a non-empty first argument',
      code: 'const a = [].concat.apply([1], xs);',
    },
    { name: 'apply on another function', code: 'const a = f.apply([], xs);' },
    { name: 'silent: xs.flatMap(() => x);', code: 'xs.flatMap(() => x);' },
    { name: 'silent: xs.flatMap((x) => y);', code: 'xs.flatMap((x) => y);' },
    {
      name: 'silent: xs.flatMap((x) => { log(x); });',
      code: 'xs.flatMap((x) => { log(x); });',
    },
    {
      name: 'silent: xs.flatMap((a, b) => b);',
      code: 'xs.flatMap((a, b) => b);',
    },
    {
      name: 'silent: xs.flatMap((a) => f(a), self);',
      code: 'xs.flatMap((a) => f(a), self);',
    },
    {
      name: 'silent: xs.flatMap((x) => x, t, u);',
      code: 'xs.flatMap((x) => x, t, u);',
    },
    { name: 'silent: xs.concat((x) => x);', code: 'xs.concat((x) => x);' },
    { name: 'silent: xs.reduce(merge, []);', code: 'xs.reduce(merge, []);' },
    {
      name: 'silent: xs.reduce((a) => a.concat(b), []);',
      code: 'xs.reduce((a) => a.concat(b), []);',
    },
    {
      name: 'silent: xs.reduce((a, b, c) => a.concat(b), []);',
      code: 'xs.reduce((a, b, c) => a.concat(b), []);',
    },
    {
      name: 'silent: xs.reduce((a, b) => c.concat(b), []);',
      code: 'xs.reduce((a, b) => c.concat(b), []);',
    },
    {
      name: 'silent: xs.reduce((a, b) => a.concat(b, c), []);',
      code: 'xs.reduce((a, b) => a.concat(b, c), []);',
    },
    {
      name: 'silent: xs.reduce((a, b) => a.concat(c), []);',
      code: 'xs.reduce((a, b) => a.concat(c), []);',
    },
    {
      name: 'silent: xs.reduce((a, b) => a.concat(b), [], extra);',
      code: 'xs.reduce((a, b) => a.concat(b), [], extra);',
    },
    {
      name: 'silent: xs.concat((a, b) => a.concat(b), []);',
      code: 'xs.concat((a, b) => a.concat(b), []);',
    },
    { name: 'silent: [].flatMap(...xs);', code: '[].flatMap(...xs);' },
    { name: 'silent: [].concat(xs);', code: '[].concat(xs);' },
    { name: 'silent: [].concat.apply([]);', code: '[].concat.apply([]);' },
    {
      name: 'silent: [].concat.concat([], xs);',
      code: '[].concat.concat([], xs);',
    },
  ],
  invalid: [
    {
      name: 'flatMap identity arrow',
      code: 'const a = xs.flatMap((x) => x);',
      output: 'const a = xs.flat();',
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'flatMap identity without parens',
      code: 'const a = xs.flatMap(x => x);',
      output: 'const a = xs.flat();',
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'flatMap identity function expression',
      code: 'const a = xs.flatMap(function (x) { return x; });',
      output: 'const a = xs.flat();',
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'flatMap identity keeps a chained receiver',
      code: 'const a = foo.bar().flatMap((x) => x).length;',
      output: 'const a = foo.bar().flat().length;',
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'reduce concat arrow',
      code: 'const a = xs.reduce((a, b) => a.concat(b), []);',
      output: 'const a = xs.flat();',
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'reduce concat with a block body',
      code: 'const a = xs.reduce((acc, cur) => { return acc.concat(cur); }, []);',
      output: 'const a = xs.flat();',
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'comments inside block the fix',
      code: 'const a = xs.flatMap((x) => /* keep */ x);',
      output: null,
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'concat spread into an empty array',
      code: 'const a = [].concat(...xs);',
      output: null,
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'concat.apply into an empty array',
      code: 'const a = [].concat.apply([], xs);',
      output: null,
      errors: [{ messageId: 'preferFlat' }],
    },
    {
      name: 'reports: xs.flatMap((a, b) => a);',
      code: 'xs.flatMap((a, b) => a);',
      errors: [{ messageId: 'preferFlat' }],
      output: 'xs.flat();',
    },
    {
      name: 'reports: xs.flatMap((x) => x, thisArg);',
      code: 'xs.flatMap((x) => x, thisArg);',
      errors: [{ messageId: 'preferFlat' }],
      output: 'xs.flat();',
    },
    {
      name: 'reports: xs.flatMap((x) => x, this);',
      code: 'xs.flatMap((x) => x, this);',
      errors: [{ messageId: 'preferFlat' }],
      output: 'xs.flat();',
    },
    {
      name: 'reports: xs.flatMap((x) => x, 1);',
      code: 'xs.flatMap((x) => x, 1);',
      errors: [{ messageId: 'preferFlat' }],
      output: 'xs.flat();',
    },
    {
      name: 'reports: xs.flatMap((x) => x, make());',
      code: 'xs.flatMap((x) => x, make());',
      errors: [{ messageId: 'preferFlat' }],
      output: null,
    },
    {
      name: 'reports: xs.flatMap((a, { b }) => a);',
      code: 'xs.flatMap((a, { b }) => a);',
      errors: [{ messageId: 'preferFlat' }],
      output: null,
    },
    {
      name: 'reports: xs.flatMap((a, b = init()) => a);',
      code: 'xs.flatMap((a, b = init()) => a);',
      errors: [{ messageId: 'preferFlat' }],
      output: null,
    },
  ],
});
