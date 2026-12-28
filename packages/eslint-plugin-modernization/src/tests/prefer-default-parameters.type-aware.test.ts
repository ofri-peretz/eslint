import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferDefaultParameters } from '../rules/prefer-default-parameters';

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
  'prefer-default-parameters (type-aware)',
  preferDefaultParameters,
  {
    valid: [
      {
        name: 'number-typed || is skipped',
        code: 'export {};\nfunction f(a?: number) { a = a || 1; return a; }',
        filename: 'src/typed-1.ts',
      },
      {
        name: 'string-typed ||= is skipped',
        code: 'export {};\nfunction f(a?: string) { a ||= "x"; return a; }',
        filename: 'src/typed-2.ts',
      },
      {
        name: 'nullable type',
        code: 'export {};\nfunction f(a?: number | null) { a ??= 1; return a; }',
        filename: 'src/typed-3.ts',
      },
    ],
    invalid: [
      {
        name: 'object typed || is reported',
        code: 'export {};\nfunction f(a?: { x: number }) { a = a || { x: 1 }; return a; }',
        filename: 'src/typed-4.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'array typed ||= is reported',
        code: 'export {};\nfunction f(a?: number[]) { a ||= []; return a; }',
        filename: 'src/typed-5.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
    ],
  },
);

ruleTester.run(
  'prefer-default-parameters (type-aware branches)',
  preferDefaultParameters,
  {
    valid: [
      {
        name: 'any may be falsy, so it is left alone',
        code: 'export {};\nfunction f(a?: any) { a ||= 1; return a; }',
        filename: 'src/typed-1.ts',
      },
      {
        name: 'unknown may be falsy, so it is left alone',
        code: 'export {};\nfunction f(a: unknown) { a ||= 1; return a; }',
        filename: 'src/typed-1.ts',
      },
      {
        name: 'bigint',
        code: 'export {};\nfunction f(a?: bigint) { a ||= 1; return a; }',
        filename: 'src/typed-1.ts',
      },
      {
        name: 'boolean with a true default',
        code: 'export {};\nfunction f(a?: boolean) { a ||= true; return a; }',
        filename: 'src/typed-1.ts',
      },
      {
        name: 'number literal zero in the type',
        code: 'export {};\nfunction f(a?: 0 | 1) { a ||= 1; return a; }',
        filename: 'src/typed-1.ts',
      },
      {
        name: 'empty string in the type',
        code: 'export {};\nfunction f(a?: "") { a ||= "x"; return a; }',
        filename: 'src/typed-1.ts',
      },
      {
        name: 'a String object type',
        code: 'export {};\nfunction f(a?: String) { a ||= "x"; return a; }',
        filename: 'src/typed-1.ts',
      },
    ],
    invalid: [
      {
        name: 'a type that is not a union',
        code: 'export {};\nfunction f(a: number) { a ||= 0; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: '?? ignores falsy members',
        code: 'export {};\nfunction f(a?: number) { a ??= 1; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'null default for a nullable object',
        code: 'export {};\nfunction f(a?: { x: 1 } | null) { a ||= null; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'false default for a boolean',
        code: 'export {};\nfunction f(a?: boolean) { a ||= false; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'a true-only type',
        code: 'export {};\nfunction f(a?: true) { a ||= false; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'truthy string literals',
        code: 'export {};\nfunction f(a?: "a" | "b") { a ||= "a"; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'truthy number literals',
        code: 'export {};\nfunction f(a?: 1 | 2) { a ||= 1; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'empty string default',
        code: 'export {};\nfunction f(a?: string) { a ||= ""; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'zero default',
        code: 'export {};\nfunction f(a?: number) { a ||= 0; return a; }',
        filename: 'src/typed-1.ts',
        errors: [{ messageId: 'preferDefault' }],
      },
    ],
  },
);
