import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noInterpolatedInlineSnapshot } from '../rules/no-interpolated-inline-snapshot';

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

ruleTester.run(
  'no-interpolated-inline-snapshot',
  noInterpolatedInlineSnapshot,
  {
    valid: [
      {
        name: 'a literal snapshot is the recorded output',
        code: 'import { expect, it, describe, test } from \'@jest/globals\';\nexpect(x).toMatchInlineSnapshot(`"a"`);',
      },
      {
        name: 'a file snapshot takes no inline text',
        code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toMatchSnapshot();",
      },
      {
        name: 'an unknown chain word',
        code: 'expect(a).to.toMatchInlineSnapshot(`${x}`);',
      },
    ],
    invalid: [
      {
        name: 'an interpolated snapshot cannot be rewritten by the runner',
        code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toMatchInlineSnapshot(`${y}`);",
        errors: [{ messageId: 'interpolation' }],
      },
      {
        name: 'the error variant is the same',
        code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nexpect(f).toThrowErrorMatchingInlineSnapshot(`${y}`);",
        errors: [{ messageId: 'interpolation' }],
      },
      {
        name: 'interpolation after property matchers is reported',
        code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toMatchInlineSnapshot({ id: 1 }, `${y}`);",
        errors: [{ messageId: 'interpolation' }],
      },
    ],
  },
);
