import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noIncompleteAssertion } from '../rules/no-incomplete-assertion';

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

ruleTester.run('no-incomplete-assertion', noIncompleteAssertion, {
  valid: [
    {
      name: 'a called matcher completes the assertion',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBe(1);",
    },
    {
      name: 'a chai property assertion is complete',
      code: "import { expect, assert } from 'chai';\nexpect(x).to.be.true;",
    },
    {
      name: 'expect with a number declares a plan',
      code: 'expect(2);',
    },
    {
      name: 'a member of an unrelated object',
      code: 'foo.equal;',
    },
    {
      name: 'a static expect call',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect.assertions(1);",
    },
    {
      name: 'a computed matcher',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x)[m];",
    },
    {
      name: 'a bare name',
      code: 'foo;',
    },
    {
      name: 'a computed matcher that is called',
      code: 'expect(x)[m]();',
    },
    {
      name: 'poll and element',
      code: 'expect.poll(f).toBe(1); expect.element(x).toBe(1);',
    },
  ],
  invalid: [
    {
      name: 'expect alone checks nothing',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x);",
      errors: [{ messageId: 'incomplete' }],
    },
    {
      name: 'a matcher that is not called checks nothing',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBe;",
      errors: [{ messageId: 'uncalled' }],
    },
    {
      name: 'a chain that stops at a word checks nothing',
      code: "import { expect, assert } from 'chai';\nexpect(x).to.be;",
      errors: [{ messageId: 'incomplete' }],
    },
    {
      name: 'an awaited bare expect',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', async () => { await expect(x); });",
      errors: [{ messageId: 'incomplete' }],
    },
    {
      name: 'a bare chai negation',
      code: "import { expect, assert } from 'chai';\nexpect(x).not;",
      errors: [{ messageId: 'incomplete' }],
    },
    {
      name: 'a bare should',
      code: "import { expect, assert } from 'chai';\nx.should;",
      errors: [{ messageId: 'incomplete' }],
    },
    {
      name: 'an uncalled assert method',
      code: "import { expect, assert } from 'chai';\nassert.equal;",
      errors: [{ messageId: 'uncalled' }],
    },
    {
      name: 'a static matcher builder',
      code: 'expect.anything();',
      errors: [{ messageId: 'incomplete' }],
    },
    {
      name: 'assert.rejects is referenced',
      code: 'assert.rejects;',
      errors: [{ messageId: 'uncalled' }],
    },
  ],
});
