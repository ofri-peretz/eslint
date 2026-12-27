import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFromRange } from '../rules/prefer-array-from-range';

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

ruleTester.run('prefer-array-from-range (type-aware)', preferArrayFromRange, {
  valid: [
    {
      name: 'a string typed length',
      code: 'export {};\ndeclare const n: string;\nconst a = [...Array(n).keys()];',
      filename: 'src/typed-1.ts',
    },
  ],
  invalid: [
    {
      name: 'number typed identifier',
      code: 'export {};\ndeclare const n: number;\nconst a = [...Array(n).keys()];',
      filename: 'src/typed-2.ts',
      output:
        'export {};\ndeclare const n: number;\nconst a = Array.from({ length: n }, (_, index) => index);',
      errors: [{ messageId: 'preferFromRange' }],
    },
  ],
});
