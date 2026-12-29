import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noIndeterminateChaiAssertion } from '../rules/no-indeterminate-chai-assertion';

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
  'no-indeterminate-chai-assertion',
  noIndeterminateChaiAssertion,
  {
    valid: [
      {
        name: 'asserting one exact outcome is determinate',
        code: "import { expect, assert } from 'chai';\nexpect(x).to.equal(1);",
      },
      {
        name: 'a named error is determinate',
        code: "import { expect, assert } from 'chai';\nexpect(f).to.throw(TypeError);",
      },
      {
        name: 'a negated bare throw is determinate',
        code: "import { expect, assert } from 'chai';\nexpect(f).to.not.throw();",
      },
      {
        name: 'a negation on unrelated code',
        code: 'a.not.include({ b: 1 });',
      },
    ],
    invalid: [
      {
        name: 'not.throw with an error type passes for every other error',
        code: "import { expect, assert } from 'chai';\nexpect(f).to.not.throw(TypeError);",
        errors: [{ messageId: 'indeterminate' }],
      },
      {
        name: 'not.include with an object passes for almost anything',
        code: "import { expect, assert } from 'chai';\nexpect(x).to.not.include({ a: 1 });",
        errors: [{ messageId: 'indeterminate' }],
      },
      {
        name: 'not.have.property with a value passes when the property is missing',
        code: "import { expect, assert } from 'chai';\nexpect(x).to.not.have.property('a', 1);",
        errors: [{ messageId: 'indeterminate' }],
      },
      {
        name: 'change().by() negated accepts no change at all',
        code: "import { expect, assert } from 'chai';\nexpect(f).to.not.change(o, 'a').by(1);",
        errors: [{ messageId: 'indeterminate' }],
      },
      {
        name: 'increase without a delta accepts any amount when negated',
        code: "import { expect, assert } from 'chai';\nexpect(f).to.increase(o, 'a').but.not.by(1);",
        errors: [{ messageId: 'indeterminate' }],
      },
      {
        name: 'ownPropertyDescriptor with a value',
        code: "import { expect, assert } from 'chai';\nexpect(x).to.not.have.ownPropertyDescriptor('a', { value: 1 });",
        errors: [{ messageId: 'indeterminate' }],
      },
    ],
  },
);
