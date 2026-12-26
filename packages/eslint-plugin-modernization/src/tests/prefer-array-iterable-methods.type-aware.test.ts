import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayIterableMethods } from '../rules/prefer-array-iterable-methods';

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

ruleTester.run(
  'prefer-array-iterable-methods (type-aware)',
  preferArrayIterableMethods,
  {
    valid: [
      {
        name: 'Set typed receiver',
        code: 'export {};\ndeclare const s: Set<number>;\nfor (const [i, v] of s.entries()) log(v);',
        filename: 'src/typed-1.ts',
      },
    ],
    invalid: [
      {
        name: 'typed array receiver',
        code: 'export {};\ndeclare const xs: string[];\nfor (const [i, v] of xs.entries()) log(v);',
        filename: 'src/typed-2.ts',
        output:
          'export {};\ndeclare const xs: string[];\nfor (const v of xs) log(v);',
        errors: [{ messageId: 'preferIterable' }],
      },
    ],
  },
);
