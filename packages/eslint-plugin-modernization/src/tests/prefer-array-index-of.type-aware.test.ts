import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayIndexOf } from '../rules/prefer-array-index-of';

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

ruleTester.run('prefer-array-index-of (type-aware)', preferArrayIndexOf, {
  valid: [],
  invalid: [
    {
      name: 'typed array',
      code: 'export {};\ndeclare const xs: string[];\nconst i = xs.findIndex((x) => x === "a");',
      filename: 'src/typed-1.ts',
      output:
        'export {};\ndeclare const xs: string[];\nconst i = xs.indexOf("a");',
      errors: [{ messageId: 'preferIndexOf' }],
    },
  ],
});
