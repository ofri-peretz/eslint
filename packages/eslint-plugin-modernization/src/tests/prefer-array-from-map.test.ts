import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFromMap } from '../rules/prefer-array-from-map';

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

ruleTester.run('prefer-array-from-map', preferArrayFromMap, {
  valid: [
    { name: 'already mapped', code: 'const a = Array.from(xs, f);' },
    { name: 'Array.from alone', code: 'const a = Array.from(xs);' },
    { name: 'map on a plain array', code: 'const a = xs.map(f);' },
    {
      name: 'from on another object',
      code: 'const a = Buffer.from(xs).map(f);',
    },
    {
      name: 'shadowed Array',
      code: 'const Array = Foo;\nconst a = Array.from(xs).map(f);',
    },
    {
      name: 'from with a mapper already',
      code: 'const a = Array.from(xs, g).map(f);',
    },
    {
      name: 'from with a spread argument',
      code: 'const a = Array.from(...xs).map(f);',
    },
    {
      name: 'map with a thisArg',
      code: 'const a = Array.from(xs).map(f, ctx);',
    },
    { name: 'map with no argument', code: 'const a = Array.from(xs).map();' },
    { name: 'optional map call', code: 'const a = Array.from(xs).map?.(f);' },
    { name: 'optional from call', code: 'const a = Array.from?.(xs).map(f);' },
  ],
  invalid: [
    {
      name: 'string subscript from',
      code: 'const a = Array["from"](xs).map((x) => x);',
      output: 'const a = Array["from"](xs, (x) => x);',
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'string subscript map',
      code: 'const a = Array.from(xs)["map"]((x) => x);',
      output: 'const a = Array.from(xs, (x) => x);',
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'inline arrow',
      code: 'const a = Array.from(xs).map((x) => x * 2);',
      output: 'const a = Array.from(xs, (x) => x * 2);',
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'two parameters',
      code: 'const a = Array.from(xs).map((x, i) => x + i);',
      output: 'const a = Array.from(xs, (x, i) => x + i);',
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'function reference is reported but not fixed',
      code: 'const a = Array.from(xs).map(f);',
      output: null,
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'three parameters use the array and are not fixed',
      code: 'const a = Array.from(xs).map((x, i, arr) => arr[i]);',
      output: null,
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'this-using function expression is not fixed',
      code: 'const a = Array.from(xs).map(function (x) { return this.k + x; });',
      output: null,
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'arguments-using function is not fixed',
      code: 'const a = Array.from(xs).map(function () { return arguments[0]; });',
      output: null,
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'globalThis shadow free usage',
      code: 'const a = Array.from(new Set(xs)).map((x) => x);',
      output: 'const a = Array.from(new Set(xs), (x) => x);',
      errors: [{ messageId: 'preferFromMap' }],
    },
    {
      name: 'chain continues',
      code: 'const a = Array.from(xs).map((x) => x).length;',
      output: 'const a = Array.from(xs, (x) => x).length;',
      errors: [{ messageId: 'preferFromMap' }],
    },
  ],
});
