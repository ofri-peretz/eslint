import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFromAsync } from '../rules/prefer-array-from-async';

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

ruleTester.run('prefer-array-from-async', preferArrayFromAsync, {
  valid: [
    {
      name: 'for await as an unbraced child',
      code: 'const out = [];\nasync function f() { if (a) for await (const x of it) out.push(x); }',
    },
    {
      name: 'already fromAsync',
      code: 'const out = await Array.fromAsync(it);',
    },
    {
      name: 'sync for-of is not async',
      code: 'const out = [];\nfor (const x of it) out.push(x);',
    },
    {
      name: 'more than a push in the body',
      code: 'const out = [];\nfor await (const x of it) { log(x); out.push(x); }',
    },
    {
      name: 'a different array is pushed to',
      code: 'const out = [];\nfor await (const x of it) other.push(x);',
    },
    {
      name: 'array is not empty',
      code: 'const out = [1];\nfor await (const x of it) out.push(x);',
    },
    {
      name: 'array is declared with let',
      code: 'let out = [];\nfor await (const x of it) out.push(x);',
    },
    {
      name: 'something sits between declaration and loop',
      code: 'const out = [];\nlog();\nfor await (const x of it) out.push(x);',
    },
    {
      name: 'push of several values',
      code: 'const out = [];\nfor await (const x of it) out.push(x, 1);',
    },
    {
      name: 'push of a spread',
      code: 'const out = [];\nfor await (const x of it) out.push(...x);',
    },
    {
      name: 'the array is iterated',
      code: 'const out = [];\nfor await (const x of out) out.push(x);',
    },
    {
      name: 'the array is read in the pushed value',
      code: 'const out = [];\nfor await (const x of it) out.push(out.length);',
    },
    {
      name: 'destructured loop variable',
      code: 'const out = [];\nfor await (const [a] of it) out.push(a);',
    },
    {
      name: 'loop variable is an existing binding',
      code: 'let x;\nconst out = [];\nfor await (x of it) out.push(x);',
    },
    {
      name: 'no declaration before the loop',
      code: 'for await (const x of it) out.push(x);',
    },
    {
      name: 'non-push method',
      code: 'const out = [];\nfor await (const x of it) out.unshift(x);',
    },
    {
      name: 'a loop that is the first statement of a block',
      code: '{\n  for await (const x of it) out.push(x);\n}',
    },
  ],
  invalid: [
    {
      name: 'push of the element',
      code: 'const out = [];\nfor await (const x of it) out.push(x);',
      errors: [{ messageId: 'preferFromAsync' }],
    },
    {
      name: 'push of a mapped awaited value',
      code: 'const out = [];\nfor await (const x of it) out.push(await f(x));',
      errors: [{ messageId: 'preferFromAsync' }],
    },
    {
      name: 'push in a block',
      code: 'const out = [];\nfor await (const x of it) {\n  out.push(x.id);\n}',
      errors: [{ messageId: 'preferFromAsync' }],
    },
    {
      name: 'inside a function',
      code: 'async function f(it) {\n  const out = [];\n  for await (const x of it) out.push(x);\n  return out;\n}',
      errors: [{ messageId: 'preferFromAsync' }],
    },
    {
      name: 'let loop variable',
      code: 'const out = [];\nfor await (let x of it) out.push(x);',
      errors: [{ messageId: 'preferFromAsync' }],
    },
  ],
});
