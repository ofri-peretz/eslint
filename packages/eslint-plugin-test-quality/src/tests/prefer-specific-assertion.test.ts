import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { preferSpecificAssertion } from '../rules/prefer-specific-assertion';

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

ruleTester.run('prefer-specific-assertion', preferSpecificAssertion, {
  valid: [
    {
      name: 'a dedicated matcher is already used',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBeNull();",
    },
    {
      name: 'comparing with a plain value is specific enough',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBe(1);",
    },
    {
      name: 'includes on an unknown receiver may not be a string',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x.includes(1)).toBe(true);",
    },
    {
      name: 'assert negated length has no matcher',
      code: "import { expect, assert } from 'chai';\nassert.notStrictEqual(x.length, 2);",
    },
    {
      name: 'assert loose equal is a different check',
      code: "import { expect, assert } from 'chai';\nassert.equal(x, null);",
    },
    {
      name: 'node assert has no matcher set',
      code: "import assert from 'node:assert';\nassert.strictEqual(x, null);",
    },
    {
      name: 'cypress without wrap',
      code: "cy.get('a').should('equal', null);",
    },
    {
      name: 'cypress with a value',
      code: "cy.wrap(x).should('equal', 1);",
    },
    {
      name: 'a comparison of unknown operands',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a > b).toBe(true);",
    },
    {
      name: 'a date comparison',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(startTime > 1).toBe(true);",
    },
    {
      name: 'a unary that is not a sign',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(!a > 1).toBe(true);",
    },
    {
      name: 'an arithmetic expression',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a + b).toBe(true);",
    },
    {
      name: 'playwright unknown getter',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { expect(await page.locator('a').boundingBox()).toBe(1); });",
    },
    {
      name: 'playwright getter on a non locator',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { expect(await repo.count()).toBe(1); });",
    },
    {
      name: 'a bigint comparison',
      code: 'expect(a > 1n).toBe(true);',
    },
    {
      name: 'two calls compared',
      code: 'expect(f() > g()).toBe(true);',
    },
  ],
  invalid: [
    {
      name: 'toBe(null) has a matcher',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBe(null);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBeNull();",
            },
          ],
        },
      ],
    },
    {
      name: 'a strict comparison loses both values',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a === b).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a).toBe(b);",
            },
          ],
        },
      ],
    },
    {
      name: 'a length equality has toHaveLength',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x.length).toBe(2);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toHaveLength(2);",
            },
          ],
        },
      ],
    },
    {
      name: 'chai equal(undefined) has be.undefined',
      code: "import { expect, assert } from 'chai';\nexpect(x).to.equal(undefined);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nexpect(x).to.be.undefined;",
            },
          ],
        },
      ],
    },
    {
      name: 'assert.strictEqual with null has isNull',
      code: "import { expect, assert } from 'chai';\nassert.strictEqual(x, null);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nassert.isNull(x);",
            },
          ],
        },
      ],
    },
    {
      name: 'a numeric comparison has its own matcher',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(count > 1).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(count).toBeGreaterThan(1);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: undefined',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBe(undefined);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBeUndefined();",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: negated undefined',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).not.toBe(undefined);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBeDefined();",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: NaN',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBe(NaN);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBeNaN();",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: Number.NaN',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBe(Number.NaN);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toBeNaN();",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a false strict inequality',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a !== b).toBe(false);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a).toBe(b);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a null comparison',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a === null).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a).toBeNull();",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a reversed undefined comparison',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(undefined !== a).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a).toBeDefined();",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a length on the left',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a.length === 2).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a).toHaveLength(2);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a length on the right',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(2 === a.length).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a).toHaveLength(2);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: instanceof',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a instanceof Foo).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a).toBeInstanceOf(Foo);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a negative operand',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(count >= -1).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(count).toBeGreaterThanOrEqual(-1);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a false numeric comparison',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(count < 10).toBe(false);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(count).toBeGreaterThanOrEqual(10);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a member operand',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(a.size <= b.total).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(a.size).toBeLessThanOrEqual(b.total);",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a string includes',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(message.includes('a')).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(message).toContain('a');",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a literal string includes',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect('abc'.includes('a')).toBe(false);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect('abc').not.toContain('a');",
            },
          ],
        },
      ],
    },
    {
      name: 'jest: a template includes',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(`abc`.includes('a')).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(`abc`).toContain('a');",
            },
          ],
        },
      ],
    },
    {
      name: 'chai negated null',
      code: "import { expect, assert } from 'chai';\nexpect(x).to.not.equal(null);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nexpect(x).to.not.be.null;",
            },
          ],
        },
      ],
    },
    {
      name: 'chai length',
      code: "import { expect, assert } from 'chai';\nexpect(x.length, 'm').to.equal(2);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nexpect(x, 'm').to.have.lengthOf(2);",
            },
          ],
        },
      ],
    },
    {
      name: 'chai boolean expression',
      code: "import { expect, assert } from 'chai';\nexpect(a === b).to.equal(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nexpect(a).to.equal(b);",
            },
          ],
        },
      ],
    },
    {
      name: 'chai negated expression',
      code: "import { expect, assert } from 'chai';\nexpect(a instanceof B).to.not.equal(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nexpect(a).to.not.be.instanceOf(B);",
            },
          ],
        },
      ],
    },
    {
      name: 'should null',
      code: "import { expect, assert } from 'chai';\nx.should.equal(null);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nx.should.be.null;",
            },
          ],
        },
      ],
    },
    {
      name: 'should negated boolean',
      code: "import { expect, assert } from 'chai';\nx.should.not.equal(undefined);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nx.should.not.be.undefined;",
            },
          ],
        },
      ],
    },
    {
      name: 'should compound receiver',
      code: "import { expect, assert } from 'chai';\n(a === b).should.equal(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\na.should.equal(b);",
            },
          ],
        },
      ],
    },
    {
      name: 'should greater than',
      code: "import { expect, assert } from 'chai';\n(count > 1).should.equal(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\ncount.should.be.above(1);",
            },
          ],
        },
      ],
    },
    {
      name: 'assert not null',
      code: "import { expect, assert } from 'chai';\nassert.notStrictEqual(x, null, 'm');",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nassert.isNotNull(x, 'm');",
            },
          ],
        },
      ],
    },
    {
      name: 'assert not undefined',
      code: "import { expect, assert } from 'chai';\nassert.notStrictEqual(x, undefined);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nassert.isDefined(x);",
            },
          ],
        },
      ],
    },
    {
      name: 'assert length',
      code: "import { expect, assert } from 'chai';\nassert.strictEqual(x.length, 2, 'm');",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nassert.lengthOf(x, 2, 'm');",
            },
          ],
        },
      ],
    },
    {
      name: 'assert boolean expression',
      code: "import { expect, assert } from 'chai';\nassert.strictEqual(a === b, true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nassert.strictEqual(a, b);",
            },
          ],
        },
      ],
    },
    {
      name: 'assert length expression',
      code: "import { expect, assert } from 'chai';\nassert.strictEqual(a.length === 2, true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nassert.lengthOf(a, 2);",
            },
          ],
        },
      ],
    },
    {
      name: 'assert instanceof',
      code: "import { expect, assert } from 'chai';\nassert.strictEqual(a instanceof B, false);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect, assert } from 'chai';\nassert.notInstanceOf(a, B);",
            },
          ],
        },
      ],
    },
    {
      name: 'a named strictEqual import',
      code: "import { assert } from 'chai';\nconst { strictEqual } = assert;\nassert.strictEqual(x, null);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { assert } from 'chai';\nconst { strictEqual } = assert;\nassert.isNull(x);",
            },
          ],
        },
      ],
    },
    {
      name: 'cypress null',
      code: "cy.wrap(x).should('equal', null);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            { messageId: 'replace', output: "cy.wrap(x).should('be.null');" },
          ],
        },
      ],
    },
    {
      name: 'cypress not undefined',
      code: "cy.wrap(x).should('not.equal', undefined);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output: "cy.wrap(x).should('not.be.undefined');",
            },
          ],
        },
      ],
    },
    {
      name: 'playwright visibility',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { expect(await page.getByRole('a').isVisible()).toBe(true); });",
      errors: [{ messageId: 'specific' }],
    },
    {
      name: 'playwright negated checked',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { const l = page.locator('a'); expect(await l.isChecked()).not.toBe(true); });",
      errors: [{ messageId: 'specific' }],
    },
    {
      name: 'playwright count',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { expect(await page.getByText('a').count()).toBe(2); });",
      errors: [{ messageId: 'specific' }],
    },
    {
      name: 'playwright negated value',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { expect(await page.getByLabel('a').inputValue()).not.toBe('x'); });",
      errors: [{ messageId: 'specific' }],
    },
    {
      name: 'a chai should on an expression',
      code: "import 'chai/register-should';\n('a' + b).should.equal(null);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import 'chai/register-should';\n('a' + b).should.be.null;",
            },
          ],
        },
      ],
    },
    {
      name: 'a nested locator',
      code: "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => { expect(await page.locator('a').locator('b').count()).toBe(1); });",
      errors: [{ messageId: 'specific' }],
    },
    {
      name: 'bigint literals',
      code: "import { expect } from '@jest/globals';\nexpect(1n > 2n).toBe(true);",
      errors: [
        {
          messageId: 'specific',
          suggestions: [
            {
              messageId: 'replace',
              output:
                "import { expect } from '@jest/globals';\nexpect(1n).toBeGreaterThan(2n);",
            },
          ],
        },
      ],
    },
  ],
});
