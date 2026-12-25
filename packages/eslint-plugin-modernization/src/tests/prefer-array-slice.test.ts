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
