import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as path from 'node:path';
import { afterAll, describe, it } from 'vitest';
import { noUnthrowableExceptionAssertion } from '../rules/no-unthrowable-exception-assertion';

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
  'no-unthrowable-exception-assertion',
  noUnthrowableExceptionAssertion,
  {
    valid: [
      {
        name: 'a callback is what toThrow needs',
        code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(() => f()).toThrow();",
        ...typed,
      },
      {
        name: 'a function value is callable',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const fn: () => void;\nexpect(fn).toThrow();",
        ...typed,
      },
      {
        name: 'rejects is the async form',
        code: "import { expect, it, describe, test } from '@jest/globals';\nawait expect(f()).rejects.toThrow();",
        ...typed,
      },
      {
        name: 'any is unknown',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare const v: any;\nexpect(v).toThrow();",
        ...typed,
      },
      {
        name: 'expect of another module',
        code: "import { expect } from '@playwright/test';\nexpect(1).toThrow();",
      },
      {
        name: 'the global expect',
        code: 'expect(1).toThrow();',
      },
      {
        name: 'a resolved value',
        code: "import { expect } from 'vitest';\nexpect(p).resolves.toThrow();",
      },
      {
        name: 'no type information',
        code: "import { expect } from 'vitest';\nexpect(1).toThrow();",
      },
      {
        name: 'a union with a function',
        code: "import { expect } from 'vitest';\ndeclare const f: (() => void) | string; expect(f).toThrow();",
        ...typed,
      },
      {
        name: 'a local expect',
        code: 'const expect = make; expect(1).toThrow();',
      },
    ],
    invalid: [
      {
        name: 'a call result that is not callable cannot throw later',
        code: "import { expect, it, describe, test } from '@jest/globals';\ndeclare function f(): number;\nexpect(f()).toThrow();",
        ...typed,
        errors: [
          {
            messageId: 'nonCallable',
            suggestions: [
              {
                messageId: 'wrap',
                output:
                  "import { expect, it, describe, test } from '@jest/globals';\ndeclare function f(): number;\nexpect(() => f()).toThrow();",
              },
            ],
          },
        ],
      },
      {
        name: 'an async callback rejects and never throws',
        code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', async () => { expect(async () => f()).toThrow(); });",
        ...typed,
        errors: [
          {
            messageId: 'asyncCallback',
            suggestions: [
              {
                messageId: 'rejects',
                output:
                  "import { expect, it, describe, test } from '@jest/globals';\nit('a', async () => { await expect((async () => f())()).rejects.toThrow(); });",
              },
            ],
          },
        ],
      },
      {
        name: 'a union of values',
        code: "import { expect } from 'vitest';\ndeclare const f: number | string; expect(f).toThrow();",
        ...typed,
        errors: [{ messageId: 'nonCallable' }],
      },
      {
        name: 'a constructed value',
        code: "import { expect } from 'vitest';\nclass A {}; expect(new A()).toThrow();",
        ...typed,
        errors: [
          {
            messageId: 'nonCallable',
            suggestions: [
              {
                messageId: 'wrap',
                output:
                  "import { expect } from 'vitest';\nclass A {}; expect(() => new A()).toThrow();",
              },
            ],
          },
        ],
      },
      {
        name: 'an async callback in a plain test',
        code: "import { expect } from 'vitest';\nit('a', () => { expect(async () => {}).toThrow(); });",
        errors: [{ messageId: 'asyncCallback' }],
      },
    ],
  },
);
