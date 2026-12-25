import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArraySlice } from '../rules/prefer-array-slice';

RuleTester.afterAll = afterAll;
RuleTester.it = (text, callback) => it(text, callback, 120_000);
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      ecmaVersion: 2025,
      sourceType: 'module',
      tsconfigRootDir: path.resolve(__dirname, '../../'),
      projectService: {
        allowDefaultProject: ['src/*.ts'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});

ruleTester.run('prefer-array-slice (type-aware)', preferArraySlice, {
  valid: [
    {
      name: 'a typed non-array with its own splice',
      code: 'export {};\ndeclare const o: { splice(n: number): number[] };\nconst a = o.splice(1)[0];',
      filename: 'src/typed-1.ts',
    },
  ],
  invalid: [
    {
      name: 'typed array',
      code: 'export {};\ndeclare const xs: number[];\nconst a = xs.splice(1)[0];',
      filename: 'src/typed-2.ts',
      output: null,
      errors: [{ messageId: 'preferSlice' }],
    },
  ],
});
