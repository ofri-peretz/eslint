import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as path from 'node:path';
import { afterAll, describe, it } from 'vitest';
import { noIncompatibleAssertionTypes } from '../rules/no-incompatible-assertion-types';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const fixtures = path.join(__dirname, 'fixtures');
const typed = {
  filename: 'file.ts',
  languageOptions: {
    parserOptions: { project: './tsconfig.json', tsconfigRootDir: fixtures },
  },
};

ruleTester.run(
  'no-incompatible-assertion-types',
  noIncompatibleAssertionTypes,
  {
    valid: [
      {
        name: 'values of one type can be equal',
        code: "import { expect, it, describe, test } from '@jest/globals';\nconst n: number = 1;\nexpect(n).toBe(2);",
        ...typed,
      },
      {
        name: 'a union that shares a member can be equal',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const v: string | number;\nexpect(v).toBe(1);",
        ...typed,
      },
      {
        name: 'any is unknown',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const v: any;\nexpect(v).toBe('1');",
        ...typed,
      },
      {
        name: 'null may be compared with anything',
        code: "import { expect, it, describe, test } from '@jest/globals';\nconst n: number = 1;\nexpect(n).toBe(null);",
        ...typed,
      },
      {
        name: 'without type information nothing is claimed',
        code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(1).toBe('1');",
      },
      {
        name: 'a loose comparison coerces',
        code: "import { expect, assert } from 'chai';\nassert.equal(1, '1');",
        ...typed,
      },
      {
        name: 'an object and a string',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const o: { a: 1 };\nexpect(o).toEqual('a');",
        ...typed,
      },
      {
        name: 'nullish actual is comparable to nothing else',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const u: undefined;\nexpect(u).toBe('a');",
        ...typed,
      },
      {
        name: 'a type parameter is unknown',
        code: "import assert from 'node:assert';\nfunction f<T>(a: T) { assert.strictEqual(a, 1); }",
        ...typed,
      },
      {
        name: 'a stubbed method',
        code: "import assert from 'node:assert';\nconst o = { m: () => 's' }; o.m = () => 1 as any; assert.strictEqual(o.m(), 1);",
        ...typed,
      },
      {
        name: 'an optional member of the same type',
        code: "import assert from 'node:assert';\ndeclare const o: { a?: { b: string } } | null; assert.strictEqual(o?.a?.b, 'x');",
        ...typed,
      },
      {
        name: 'a plain reassignment',
        code: "import assert from 'node:assert';\nlet x = 1; x = 2; assert.strictEqual(x, 2);",
        ...typed,
      },
    ],
    invalid: [
      {
        name: 'a number can never strictly equal a string',
        code: "import { expect, it, describe, test } from '@jest/globals';\nconst n: number = 1;\nexpect(n).toBe('1');",
        ...typed,
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'assert.strictEqual has the same problem',
        code: "import assert from 'node:assert';\ndeclare const b: boolean;\nassert.strictEqual(b, 'true');",
        ...typed,
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'a bigint and a number',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const n: bigint;\nexpect(n).toBe(1);",
        ...typed,
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'a symbol and a string',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const s: symbol;\nexpect(s).toBe('a');",
        ...typed,
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'a matcher overridden by assignment is still compared',
        code: "import { expect, it, describe, test } from '@jest/globals';\nexpect.toBe = x;\nexpect(1).toBe('1');",
        ...typed,
        errors: [{ messageId: 'incompatible' }],
      },
    ],
  },
);
