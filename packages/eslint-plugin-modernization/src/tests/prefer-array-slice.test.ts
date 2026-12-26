import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArraySlice } from '../rules/prefer-array-slice';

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

ruleTester.run('prefer-array-slice', preferArraySlice, {
  valid: [
    { name: 'slice element deleted', code: 'delete xs.splice(1)[0];' },
    { name: 'slice element incremented', code: 'xs.splice(1)[0]++;' },
    { name: 'slice element assigned', code: 'xs.splice(2)[0] = 1;' },
    {
      name: 'slice element is a for-of target',
      code: 'for (xs.splice(3)[0] of ys) log();',
    },
    {
      name: 'slice element is a for-in target',
      code: 'for (xs.splice(4)[0] in ys) log();',
    },
    { name: 'slice element in array pattern', code: '[xs.splice(5)[0]] = ys;' },
    {
      name: 'slice element in object pattern',
      code: '({ a: xs.splice(6)[0] } = ys);',
    },
    { name: 'slice already', code: 'const a = xs.slice(1)[0];' },
    { name: 'splice result stored', code: 'const removed = xs.splice(1);' },
    {
      name: 'splice with two arguments',
      code: 'const a = xs.splice(1, 1)[0];',
    },
    { name: 'splice with no arguments', code: 'const a = xs.splice()[0];' },
    {
      name: 'splice with a spread argument',
      code: 'const a = xs.splice(...args)[0];',
    },
    { name: 'write to the result', code: 'xs.splice(1)[0] = 1;' },
    { name: 'delete from the result', code: 'delete xs.splice(1)[0];' },
    { name: 'update of the result', code: 'xs.splice(1)[0]++;' },
    { name: 'destructuring the result', code: 'const [a] = xs.splice(1);' },
    { name: 'length read', code: 'const a = xs.splice(1).length;' },
    {
      name: 'other method on the result',
      code: 'const a = xs.splice(1).map(f);',
    },
    { name: 'optional index', code: 'const a = xs.splice(1)?.[0];' },
    { name: 'at with two arguments', code: 'const a = xs.splice(1).at(0, 1);' },
  ],
  invalid: [
    {
      name: 'assignment right side',
      code: 'b = xs.splice(7)[0];',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'typeof read',
      code: 'typeof xs.splice(8)[0];',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'for of right side',
      code: 'for (const q of xs.splice(9)[0]) log(q);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'for in right side',
      code: 'for (const q in xs.splice(10)[0]) log(q);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'object value read',
      code: '({ a: xs.splice(11)[0] });',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'array literal read',
      code: '[xs.splice(12)[0]];',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'index read',
      code: 'const a = xs.splice(1)[0];',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'negative start',
      code: 'const a = xs.splice(-1)[0];',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'at read',
      code: 'const a = xs.splice(1).at(0);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'at negative',
      code: 'const a = xs.splice(1).at(-1);',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
    {
      name: 'computed index',
      code: 'const a = xs.splice(n)[i + 1];',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
  ],
});
