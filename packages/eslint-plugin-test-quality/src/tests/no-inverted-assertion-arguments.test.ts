import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noInvertedAssertionArguments } from '../rules/no-inverted-assertion-arguments';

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
  'no-inverted-assertion-arguments',
  noInvertedAssertionArguments,
  {
    valid: [
      {
        name: 'actual first, expected second is the documented order',
        code: "import { expect, assert } from 'chai';\nassert.equal(f(), 1);",
      },
      {
        name: 'two computed values have no obvious order',
        code: "import { expect, assert } from 'chai';\nassert.equal(a.x, b.x);",
      },
      {
        name: 'jest has the value under test in expect()',
        code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(f()).toBe(1);",
      },
      {
        name: 'a computed matcher name',
        code: "it('a', () => { expect(x)[m](1); });",
      },
      {
        name: 'fail on a deeper object',
        code: "it('a', () => { a.b.fail(1, total); });",
      },
      {
        name: 'an unrelated method',
        code: "it('a', () => { foo.bar(1, total); });",
      },
      {
        name: 'equal outside an expectation',
        code: "it('a', () => { a.equal(total); });",
      },
      {
        name: 'a literal expected value',
        code: "it('a', () => { expect(total).to.equal(1); });",
      },
    ],
    invalid: [
      {
        name: 'a literal in the actual position swaps the failure message',
        code: "import { expect, assert } from 'chai';\nit('a', () => { assert.equal(1, f()); });",
        errors: [
          {
            messageId: 'inverted',
            suggestions: [
              {
                messageId: 'swap',
                output:
                  "import { expect, assert } from 'chai';\nit('a', () => { assert.equal(f(), 1); });",
              },
            ],
          },
        ],
      },
      {
        name: 'expect(literal) compared with a value is inverted',
        code: "import { expect, assert } from 'chai';\nit('a', () => { expect(1).to.equal(f()); });",
        errors: [
          {
            messageId: 'inverted',
            suggestions: [
              {
                messageId: 'swap',
                output:
                  "import { expect, assert } from 'chai';\nit('a', () => { expect(f()).to.equal(1); });",
              },
            ],
          },
        ],
      },
      {
        name: 'assert.fail with a literal actual',
        code: "it('a', () => { assert.fail(1, total); });",
        errors: [
          {
            messageId: 'inverted',
            suggestions: [
              {
                messageId: 'swap',
                output: "it('a', () => { assert.fail(total, 1); });",
              },
            ],
          },
        ],
      },
    ],
  },
);
