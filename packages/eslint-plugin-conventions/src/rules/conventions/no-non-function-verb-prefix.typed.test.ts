/**
 * With type information a verb-prefixed name is judged by its type, not its
 * initializer: `const getUser = load()` is fine when `load()` returns a function
 * and wrong when it returns a string. The typed half runs on ESLint only.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import * as path from 'node:path';
import { noNonFunctionVerbPrefix } from './no-non-function-verb-prefix';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
// The first typed case builds a TypeScript program; give it room under load.
RuleTester.it = (text, callback) => it(text, callback, 120_000);

const typed = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      tsconfigRootDir: path.resolve(
        __dirname,
        '../../tests/fixtures/verb-prefix-typed',
      ),
      project: './tsconfig.json',
    },
  },
});
const filename = 'typed.ts';
const prelude = `declare const fn: () => number; declare const s: string; declare const a: any; declare const u: unknown; declare const maybe: (() => number) | undefined; declare const mixed: string | number;\n`;

typed.run(
  'no-non-function-verb-prefix with type information',
  noNonFunctionVerbPrefix,
  {
    valid: [
      {
        name: 'accepts: a function-typed value',
        filename,
        code: `${prelude}const getUser = fn;`,
      },
      { name: 'accepts: any', filename, code: `${prelude}const getUser = a;` },
      {
        name: 'accepts: unknown',
        filename,
        code: `${prelude}const getUser = u;`,
      },
      {
        name: 'accepts: a union with a callable member',
        filename,
        code: `${prelude}const getUser = maybe;`,
      },
      {
        // A destructuring pattern is not an object literal: no check runs, even
        // though the value it binds is a string.
        name: 'accepts: a string destructured from an object pattern',
        filename,
        code: `${prelude}declare const api: { getUser: string };\nconst { getUser } = api;`,
      },
    ],
    invalid: [
      {
        name: 'reports: a string-typed value',
        filename,
        code: `${prelude}const getUser = s;`,
        errors: [{ messageId: 'notAFunction' }],
      },
      {
        name: 'reports: a union of non-callables',
        filename,
        code: `${prelude}const getUser = mixed;`,
        errors: [{ messageId: 'notAFunction' }],
      },
    ],
  },
);
