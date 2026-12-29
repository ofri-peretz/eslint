import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noCompoundAssertion } from '../rules/no-compound-assertion';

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

ruleTester.run('no-compound-assertion', noCompoundAssertion, {
  valid: [
    {
      name: 'two separate assertions name what failed',
      code: "import { expect, assert } from 'chai';\nassert.ok(a);\nassert.ok(b);",
    },
    {
      name: 'a disjunction cannot be split',
      code: "import { expect, assert } from 'chai';\nassert.ok(a || b);",
    },
    {
      name: 'a comparison is a single claim',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a === 1).toBe(true);",
    },
    {
      name: 'a guard chain is one claim',
      code: "import assert from 'node:assert';\nassert.ok(x && x.y);",
    },
    {
      name: 'a this guard chain is one claim',
      code: "import assert from 'node:assert';\nassert.ok(this.x && this.x['y']);",
    },
    {
      name: 'a type predicate guard is one claim',
      code: "import assert from 'node:assert';\nassert.ok(isObject(x) && x.y);",
    },
    {
      name: 'an Array.isArray guard is one claim',
      code: "import assert from 'node:assert';\nassert.ok(Array.isArray(x) && x.length > 0);",
    },
    {
      name: 'an instanceof guard is one claim',
      code: "import assert from 'node:assert';\nassert.ok(x instanceof Foo && x.bar);",
    },
    {
      name: 'an in guard is one claim',
      code: "import assert from 'node:assert';\nassert.ok('a' in x && x.a > 1);",
    },
    {
      name: 'a null check guard is one claim',
      code: "import assert from 'node:assert';\nassert.ok(x !== null && x.a);",
    },
    {
      name: 'a reversed undefined check guard is one claim',
      code: "import assert from 'node:assert';\nassert.ok(undefined != x && x.a);",
    },
    {
      name: 'a typeof guard is one claim',
      code: "import assert from 'node:assert';\nassert.ok(typeof x === 'object' && x.a);",
    },
    {
      name: 'a negated falsy guard chain is one claim',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(!(x && x.a)).toBeFalsy();",
    },
    {
      name: 'a conjunction asserted falsy cannot be split',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a > 0 && b > 0).toBeFalsy();",
    },
    {
      name: 'another matcher is not a boolean assertion',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a && b).toBe(1);",
    },
    {
      name: 'assert.ok without an argument has nothing to split',
      code: "import assert from 'node:assert';\nassert.ok();",
    },
    {
      name: 'assert.ok without an argument',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok(); });",
    },
    {
      name: 'a single comparison',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok(a === 1); });",
    },
  ],
  invalid: [
    {
      name: 'assert.ok of a conjunction hides which half failed',
      code: "import assert from 'node:assert';\nassert.ok(a > 0 && b > 0);",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'expect of a conjunction hides which half failed',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a > 0 && b > 0).toBeTruthy();",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'a falsy disjunction is two claims',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a > 0 || b > 0).toBeFalsy();",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'a negated truthy of a disjunction is two claims',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(!(a > 0 || b > 0)).toBeTruthy();",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'not.toBeFalsy is truthy',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a > 0 && b > 0).not.toBeFalsy();",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'a negated falsy of a conjunction is two claims',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(!(a > 0 && b > 0)).toBeFalsy();",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'two unrelated names are two claims',
      code: "import assert from 'node:assert';\nassert.ok(a && b);",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'instanceof on a call',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok(f() instanceof A && b); });",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'in on a call',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok('a' in f() && b); });",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'a call that is not a predicate',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok(f(x) && b); });",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'a relational comparison',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok(a > 1 && b); });",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'a negation operand',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok(-a && b); });",
      errors: [{ messageId: 'compound' }],
    },
    {
      name: 'an equality that is not a type test',
      code: "import assert from 'node:assert';\nit('a', () => { assert.ok(a === 1 && b); });",
      errors: [{ messageId: 'compound' }],
    },
  ],
});
