import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFlatMap } from '../rules/prefer-array-flat-map';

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

ruleTester.run('prefer-array-flat-map (type-aware)', preferArrayFlatMap, {
  valid: [
    {
      name: 'a typed Observable',
      code: 'export {};\ndeclare const o: { map(f: () => void): { flat(): void } };\no.map(() => 1).flat();',
      filename: 'src/typed-1.ts',
    },
  ],
  invalid: [
    {
      name: 'typed array',
      code: 'export {};\ndeclare const xs: number[];\nconst a = xs.map((x) => [x]).flat();',
      filename: 'src/typed-2.ts',
      output:
        'export {};\ndeclare const xs: number[];\nconst a = xs.flatMap((x) => [x]);',
      errors: [{ messageId: 'preferFlatMap' }],
    },
  ],
});
