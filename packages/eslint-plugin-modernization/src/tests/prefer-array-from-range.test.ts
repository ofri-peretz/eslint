import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFromRange } from '../rules/prefer-array-from-range';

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

ruleTester.run('prefer-array-from-range', preferArrayFromRange, {
  valid: [
    { name: 'single non-spread element', code: 'const a = [Array(5).keys()];' },
    {
      name: 'already a range',
      code: 'const a = Array.from({ length: 5 }, (_, i) => i);',
    },
    {
      name: 'plain identifier length is unknown',
      code: 'const a = [...Array(n).keys()];',
    },
    { name: 'negative literal', code: 'const a = [...Array(-1).keys()];' },
    { name: 'fractional literal', code: 'const a = [...Array(1.5).keys()];' },
    {
      name: 'too large literal',
      code: 'const a = [...Array(4294967296).keys()];',
    },
    { name: 'string literal', code: 'const a = [...Array("3").keys()];' },
    {
      name: 'Array with two arguments',
      code: 'const a = [...Array(1, 2).keys()];',
    },
    { name: 'Array with no arguments', code: 'const a = [...Array().keys()];' },
    { name: 'spread of a spread', code: 'const a = [...Array(...n).keys()];' },
    {
      name: 'entries instead of keys',
      code: 'const a = [...Array(5).entries()];',
    },
    { name: 'keys with an argument', code: 'const a = [...Array(5).keys(1)];' },
    {
      name: 'extra elements in the array',
      code: 'const a = [0, ...Array(5).keys()];',
    },
    {
      name: 'shadowed Array',
      code: 'const Array = Foo;\nconst a = [...Array(5).keys()];',
    },
    { name: 'keys of a real object', code: 'const a = [...Object.keys(o)];' },
    {
      name: 'Array.from of a plain array keys',
      code: 'const a = Array.from(xs.keys());',
    },
    {
      name: 'Array.from with a mapper',
      code: 'const a = Array.from(Array(5).keys(), f);',
    },
  ],
  invalid: [
    {
      name: 'string subscript length',
      code: 'const a = [...Array(xs["length"]).keys()];',
      output:
        'const a = Array.from({ length: xs["length"] }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: 'comment inside suppresses the fix',
      code: 'const a = [.../* c */ Array(5).keys()];',
      output: null,
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: 'literal length',
      code: 'const a = [...Array(5).keys()];',
      output: 'const a = Array.from({ length: 5 }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: 'new Array',
      code: 'const a = [...new Array(5).keys()];',
      output: 'const a = Array.from({ length: 5 }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: 'zero',
      code: 'const a = [...Array(0).keys()];',
      output: 'const a = Array.from({ length: 0 }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: '.length',
      code: 'const a = [...Array(xs.length).keys()];',
      output:
        'const a = Array.from({ length: xs.length }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: 'arithmetic',
      code: 'const a = [...Array(n - 1).keys()];',
      output: 'const a = Array.from({ length: n - 1 }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: 'Array.from of keys',
      code: 'const a = Array.from(Array(5).keys());',
      output: 'const a = Array.from({ length: 5 }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
    {
      name: 'inside a larger expression',
      code: 'for (const i of [...Array(3).keys()]) log(i);',
      output:
        'for (const i of Array.from({ length: 3 }, (_, index) => index)) log(i);',
      errors: [{ messageId: 'preferFromRange' }],
    },
  ],
});
