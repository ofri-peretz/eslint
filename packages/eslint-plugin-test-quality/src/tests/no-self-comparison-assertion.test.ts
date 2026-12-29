import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noSelfComparisonAssertion } from '../rules/no-self-comparison-assertion';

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

ruleTester.run('no-self-comparison-assertion', noSelfComparisonAssertion, {
  valid: [
    {
      name: 'actual and expected differ',
      code: "import { expect, assert } from 'chai';\nassert.equal(a.id, b.id);",
    },
    {
      name: 'two equal literals are a placeholder, not this defect',
      code: "import { expect, assert } from 'chai';\nassert.equal(1, 1);",
    },
    {
      name: 'no chai import',
      code: 'expect(a).to.equal(a);',
    },
    {
      name: 'a call on a computed base',
      code: '(a || b).f(c, c);',
    },
    {
      name: 'another function',
      code: 'f(a, a);',
    },
    {
      name: 'another function in a chai file',
      code: "import { expect } from 'chai';\nf(a, a);",
    },
    {
      name: 'a computed base in a chai file',
      code: "import { expect } from 'chai';\n(a || b)(c, c);",
    },
  ],
  invalid: [
    {
      name: 'an expression compared with itself always passes',
      code: "import { expect, assert } from 'chai';\nassert.equal(a.id, a.id);",
      errors: [{ messageId: 'duplicate' }],
    },
    {
      name: 'the expect form repeats the subject',
      code: "import { expect, assert } from 'chai';\nexpect(a).to.equal(a);",
      errors: [{ messageId: 'duplicate' }],
    },
    {
      name: 'should compares the subject with itself',
      code: "import { expect, assert } from 'chai';\na.should.equal(a);",
      errors: [{ messageId: 'duplicate' }],
    },
  ],
});
