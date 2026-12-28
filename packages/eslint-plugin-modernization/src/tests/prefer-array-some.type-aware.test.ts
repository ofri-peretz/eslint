import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArraySome } from '../rules/prefer-array-some';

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

ruleTester.run('prefer-array-some (type-aware)', preferArraySome, {
  valid: [
    {
      name: 'typed Set with findIndex',
      code: 'export {};\ndeclare const s: { findIndex(f: () => void): number };\nconst a = s.findIndex(f) !== -1;',
      filename: 'src/typed-1.ts',
    },
  ],
  invalid: [
    {
      name: 'typed array',
      code: 'export {};\ndeclare const xs: number[];\nconst a = xs.findIndex((x) => x > 1) !== -1;',
      filename: 'src/typed-2.ts',
      output:
        'export {};\ndeclare const xs: number[];\nconst a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
  ],
});
