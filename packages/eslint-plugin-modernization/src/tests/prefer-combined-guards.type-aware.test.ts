import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferCombinedGuards } from '../rules/prefer-combined-guards';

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

ruleTester.run('prefer-combined-guards (type-aware)', preferCombinedGuards, {
  valid: [
    {
      name: 'narrowing changes the type',
      code: 'export {};\ndeclare const v: string | number;\nfunction f() { if (typeof v === "string") return v; if (typeof v === "number") return v; }',
      filename: 'src/typed-1.ts',
    },
  ],
  invalid: [
    {
      name: 'multi statement bodies behind the option',
      code: 'export {};\ndeclare const a: boolean;\ndeclare const b: boolean;\ndeclare function log(): void;\nfunction f() { if (a) { log(); return; } if (b) { log(); return; } }',
      options: [{ checkMultiStatementBodies: true }],
      filename: 'src/typed-2.ts',
      output:
        'export {};\ndeclare const a: boolean;\ndeclare const b: boolean;\ndeclare function log(): void;\nfunction f() { if (a || b) { log(); return; } }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'same types with type information',
      code: 'export {};\ndeclare const a: boolean;\ndeclare const b: boolean;\nif (a) throw new Error("x");\nif (b) throw new Error("x");',
      filename: 'src/typed-3.ts',
      output:
        'export {};\ndeclare const a: boolean;\ndeclare const b: boolean;\nif (a || b) throw new Error("x");',
      errors: [{ messageId: 'preferCombined' }],
    },
  ],
});
