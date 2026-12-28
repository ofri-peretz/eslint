import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferDirectIteration } from '../rules/prefer-direct-iteration';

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

ruleTester.run('prefer-direct-iteration (type-aware)', preferDirectIteration, {
  valid: [
    {
      name: 'typed Map values',
      code: 'export {};\ndeclare const m: Map<string, number>;\nfor (const v of m.values()) use(v);',
      filename: 'src/typed-1.ts',
    },
    {
      name: 'typed custom class',
      code: 'export {};\nclass Bag { values() { return [1]; } }\ndeclare const b: Bag;\nfor (const x of b.values()) use(x);',
      filename: 'src/typed-2.ts',
    },
    {
      name: 'any receiver',
      code: 'export {};\ndeclare const a: any;\nfor (const x of a.values()) use(x);',
      filename: 'src/typed-3.ts',
    },
  ],
  invalid: [
    {
      name: 'typed array values',
      code: 'export {};\ndeclare const a: number[];\nfor (const x of a.values()) use(x);',
      filename: 'src/typed-4.ts',
      output:
        'export {};\ndeclare const a: number[];\nfor (const x of a) use(x);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'typed map entries',
      code: 'export {};\ndeclare const m: Map<string, number>;\nfor (const [k, v] of m.entries()) use(k, v);',
      filename: 'src/typed-5.ts',
      output:
        'export {};\ndeclare const m: Map<string, number>;\nfor (const [k, v] of m) use(k, v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'typed readonly set values',
      code: 'export {};\ndeclare const s: ReadonlySet<string>;\nconst a = [...s.values()];',
      filename: 'src/typed-6.ts',
      output:
        'export {};\ndeclare const s: ReadonlySet<string>;\nconst a = [...s];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'typed tuple values',
      code: 'export {};\ndeclare const t: [number, string];\nfor (const x of t.values()) use(x);',
      filename: 'src/typed-7.ts',
      output:
        'export {};\ndeclare const t: [number, string];\nfor (const x of t) use(x);',
      errors: [{ messageId: 'preferDirect' }],
    },
  ],
});

ruleTester.run(
  'prefer-direct-iteration (type-aware branches)',
  preferDirectIteration,
  {
    valid: [],
    invalid: [
      {
        name: 'a union of default iterables',
        code: 'export {};\ndeclare const u: number[] | Set<string>;\nfor (const x of u.values()) use(x);',
        output:
          'export {};\ndeclare const u: number[] | Set<string>;\nfor (const x of u) use(x);',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDirect' }],
      },
    ],
  },
);
