import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noBareAssertCall } from '../rules/no-bare-assert-call';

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

ruleTester.run('no-bare-assert-call', noBareAssertCall, {
  valid: [
    {
      name: 'assert.ok names the check',
      code: "import assert from 'node:assert';\nassert.ok(value);",
    },
    {
      name: 'a local function called assert is user code',
      code: 'const assert = (v) => v;\nassert(value);',
    },
    {
      name: 'a named import that is not assert is left alone',
      code: "import { equal } from 'node:assert';\nequal(a, b);",
    },
    {
      name: 'a type only import is not callable',
      code: "import type assert from 'node:assert';\nassert(x);",
    },
    {
      name: 'assert from another module',
      code: "import assert from 'x';\nassert(y);",
    },
    {
      name: 'a named function import',
      code: "import { ok } from 'node:assert';\nok(a);",
    },
    {
      name: 'a global assert',
      code: 'assert(x);',
    },
    {
      name: 'a namespace import',
      code: "import * as assert from 'node:assert';\nassert.ok(a);",
    },
  ],
  invalid: [
    {
      name: 'calling the node assert module directly is inconsistent',
      code: "import assert from 'node:assert';\nassert(value);",
      errors: [{ messageId: 'bareAssert' }],
      output: "import assert from 'node:assert';\nassert.ok(value);",
    },
    {
      name: 'the strict named export is the same function',
      code: "import { strict as assert } from 'assert';\nassert(value, 'msg');",
      errors: [{ messageId: 'bareAssert' }],
      output:
        "import { strict as assert } from 'assert';\nassert.ok(value, 'msg');",
    },
    {
      name: 'a default import from the unprefixed assert module is reported',
      code: "import assert from 'assert';\nassert(a === b);",
      errors: [{ messageId: 'bareAssert' }],
      output: "import assert from 'assert';\nassert.ok(a === b);",
    },
  ],
});
