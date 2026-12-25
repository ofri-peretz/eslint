import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayIterableMethods } from '../rules/prefer-array-iterable-methods';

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

ruleTester.run('prefer-array-iterable-methods', preferArrayIterableMethods, {
  valid: [
    {
      name: 'both bindings used',
      code: 'const xs = [1];\nfor (const [i, v] of xs.entries()) log(i, v);',
    },
    {
      name: 'neither binding used',
      code: 'const xs = [1];\nfor (const [i, v] of xs.entries()) log();',
    },
    {
      name: 'Map entries',
      code: 'const m = new Map();\nfor (const [k, v] of m.entries()) log(v);',
    },
    {
      name: 'unknown receiver without types',
      code: 'for (const [i, v] of xs.entries()) log(v);',
    },
    {
      name: 'let-bound array that is reassigned',
      code: 'let xs = [1];\nxs = other;\nfor (const [i, v] of xs.entries()) log(v);',
    },
    {
      name: 'for await',
      code: 'async function f() { const xs = [1];\n for await (const [i, v] of xs.entries()) log(v); }',
    },
    {
      name: 'destructuring default',
      code: 'const xs = [1];\nfor (const [i, v = 1] of xs.entries()) log(i);',
    },
    {
      name: 'rest element',
      code: 'const xs = [1];\nfor (const [i, ...v] of xs.entries()) log(i);',
    },
    {
      name: 'no pattern',
      code: 'const xs = [1];\nfor (const e of xs.entries()) log(e);',
    },
    {
      name: 'entries with an argument',
      code: 'const xs = [1];\nfor (const [i, v] of xs.entries(1)) log(v);',
    },
    {
      name: 'already direct',
      code: 'const xs = [1];\nfor (const v of xs) log(v);',
    },
    {
      name: 'index used in the body of a nested closure',
      code: 'const xs = [1];\nfor (const [i, v] of xs.entries()) setTimeout(() => log(i, v));',
    },
  ],
  invalid: [
    {
      name: 'index unused',
      code: 'const xs = [1];\nfor (const [, v] of xs.entries()) log(v);',
      output: 'const xs = [1];\nfor (const v of xs) log(v);',
      errors: [{ messageId: 'preferIterable' }],
    },
    {
      name: 'index named but unused',
      code: 'const xs = [1];\nfor (const [i, v] of xs.entries()) log(v);',
      output: 'const xs = [1];\nfor (const v of xs) log(v);',
      errors: [{ messageId: 'preferIterable' }],
    },
    {
      name: 'value unused',
      code: 'const xs = [1];\nfor (const [i, v] of xs.entries()) log(i);',
      output: 'const xs = [1];\nfor (const i of xs.keys()) log(i);',
      errors: [{ messageId: 'preferIterable' }],
    },
    {
      name: 'value omitted',
      code: 'const xs = [1];\nfor (const [i] of xs.entries()) log(i);',
      output: 'const xs = [1];\nfor (const i of xs.keys()) log(i);',
      errors: [{ messageId: 'preferIterable' }],
    },
    {
      name: 'array literal receiver',
      code: 'for (const [i, v] of [1, 2].entries()) log(v);',
      output: 'for (const v of [1, 2]) log(v);',
      errors: [{ messageId: 'preferIterable' }],
    },
  ],
});
