import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noTrivialAssertion } from '../rules/no-trivial-assertion';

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

ruleTester.run('no-trivial-assertion', noTrivialAssertion, {
  valid: [
    {
      name: 'a value from the code under test can fail',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(f()).toBeTruthy();",
    },
    {
      name: 'expect(false).toBe(true) is used to fail',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(false).toBe(true);",
    },
    {
      name: 'deep equality with a new object is a real comparison',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(f()).toEqual({});",
    },
    {
      name: 'different constants can fail',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(1).toBe(2);",
    },
    {
      name: 'deep equality of a variable',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(x).toEqual(1);",
    },
    {
      name: 'a bigint cannot take unary plus',
      code: "it('a', () => { expect(+1n).toBe(x); });",
    },
    {
      name: 'mixed bigint arithmetic throws',
      code: "it('a', () => { expect(1n + 1).toBe(x); });",
    },
    {
      name: 'a self referring const has no value',
      code: "it('a', () => { const a = -a; expect(a).toBe(1); });",
    },
    {
      name: 'an unsupported unary operator',
      code: "it('a', () => { expect(~1).toBeTruthy(); });",
    },
    {
      name: 'an unknown operand',
      code: "it('a', () => { expect(1 + x).toBeTruthy(); });",
    },
    {
      name: 'an unsupported operator',
      code: "it('a', () => { expect('a' in {}).toBe(true); });",
    },
    {
      name: 'a template with substitutions',
      code: "it('a', () => { expect(`${x}`).toBeTruthy(); });",
    },
    {
      name: 'a regex is not a constant',
      code: "it('a', () => { expect(/a/).toBeFalsy(); });",
    },
    {
      name: 'strict deepEqual skips primitives',
      code: "import assert from 'assert/strict';\nit('a', () => { assert.deepEqual(1, 1); });",
    },
    {
      name: 'an unknown variable',
      code: "it('a', () => { expect(x).toBe(1); });",
    },
    {
      name: 'assert.ok without an argument',
      code: "import assert from 'assert';\nit('a', () => { assert.ok(); });",
    },
    {
      name: 'an assert method that does not compare',
      code: "import assert from 'assert';\nit('a', () => { assert.throws(run); });",
    },
    {
      name: 'a computed matcher',
      code: "it('a', () => { matchers[name](1); });",
    },
    {
      name: 'should outside cypress',
      code: "it('a', () => { a.should('eq', 1); });",
    },
    {
      name: 'a cypress chainer that is not a literal',
      code: "it('a', () => { cy.wrap(1).should(check); });",
    },
    {
      name: 'a cypress visibility chainer',
      code: "it('a', () => { cy.wrap(1).should('be.visible'); });",
    },
    {
      name: 'a cypress deep equality',
      code: "it('a', () => { cy.wrap(1).should('deep.equal', 1); });",
    },
    {
      name: 'an unknown chai word',
      code: "it('a', () => { expect(1).to.foo.equal(1); });",
    },
    {
      name: 'expect without a value',
      code: "it('a', () => { expect().to.equal(1); });",
    },
    {
      name: 'a chai property without a value',
      code: "it('a', () => { expect().to.be.true; });",
    },
    {
      name: 'chai deep equality',
      code: "it('a', () => { expect(1).to.deep.equal(1); });",
    },
    {
      name: 'chai eql',
      code: "it('a', () => { expect(1).to.eql(1); });",
    },
    {
      name: 'a computed link in an expectation',
      code: "it('a', () => { expect(x)[m].toBe(1); });",
    },
    {
      name: 'a deeper assert member',
      code: "it('a', () => { assert.a.b(1, 1); });",
    },
    {
      name: 'a member of a non expect call',
      code: "it('a', () => { load().toBe(1); });",
    },
    {
      name: 'a template cypress chainer',
      code: 'cy.wrap(x).should(`equal`, []);',
    },
    {
      name: 'a matcher without its argument',
      code: 'expect(1).toBe();',
    },
    {
      name: 'a sum with an unknown side',
      code: 'expect(a + 1).toBeTruthy();',
    },
    {
      name: 'an operator that is not folded',
      code: 'expect(1 in 2).toBeTruthy();',
    },
  ],
  invalid: [
    {
      name: 'a constant that always satisfies its matcher',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(true).toBe(true);",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'assert.ok of a literal passes for any code',
      code: "import assert from 'node:assert';\nassert.ok(1);",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'toBe with a new array can never match',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(f()).toBe([]);",
      errors: [
        {
          messageId: 'freshIdentity',
          suggestions: [
            {
              messageId: 'useDeep',
              output:
                "import { expect, it, describe, test } from '@jest/globals';\nexpect(f()).toEqual([]);",
            },
          ],
        },
      ],
    },
    {
      name: 'a new object is always truthy',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect({}).toBeTruthy();",
      errors: [{ messageId: 'freshPredicate' }],
    },
    {
      name: 'a chai property on a constant',
      code: "import { expect, assert } from 'chai';\nexpect(true).to.be.true;",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a constant falsy assertion',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(0).toBeFalsy();",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a constant defined assertion',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(1).toBeDefined();",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a constant undefined assertion',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(undefined).toBeUndefined();",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a constant null assertion',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(null).toBeNull();",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a constant identical assertion',
      code: "import { expect, it, describe, test } from '@jest/globals';\nexpect(1).toBe(1);",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'chai be.false on false',
      code: "import { expect, assert } from 'chai';\nexpect(false).to.be.false;",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'chai exist on a literal',
      code: "import { expect, assert } from 'chai';\nexpect(1).to.exist;",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'loose equality of constants',
      code: "import { expect, assert } from 'chai';\nassert.equal(1, '1');",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'strictEqual with a new object',
      code: "import { expect, assert } from 'chai';\nassert.strictEqual(x, {});",
      errors: [
        {
          messageId: 'freshIdentity',
          suggestions: [
            {
              messageId: 'useDeep',
              output:
                "import { expect, assert } from 'chai';\nassert.deepEqual(x, {});",
            },
          ],
        },
      ],
    },
    {
      name: 'chai equal with a new array',
      code: "import { expect, assert } from 'chai';\nexpect(x).to.equal([]);",
      errors: [
        {
          messageId: 'freshIdentity',
          suggestions: [
            {
              messageId: 'useDeep',
              output:
                "import { expect, assert } from 'chai';\nexpect(x).to.eql([]);",
            },
          ],
        },
      ],
    },
    {
      name: 'constant folding: plus',
      code: "it('a', () => { expect(1 + 1).toBe(2); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: minus',
      code: "it('a', () => { expect(2 - 1).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: times',
      code: "it('a', () => { expect(2 * 2).toBe(4); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: divide',
      code: "it('a', () => { expect(4 / 2).toBe(2); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: modulo',
      code: "it('a', () => { expect(5 % 2).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: power',
      code: "it('a', () => { expect(2 ** 3).toBe(8); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: shift left',
      code: "it('a', () => { expect(1 << 1).toBe(2); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: shift right',
      code: "it('a', () => { expect(2 >> 1).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: unsigned shift',
      code: "it('a', () => { expect(2 >>> 1).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: bit and',
      code: "it('a', () => { expect(1 & 1).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: bit or',
      code: "it('a', () => { expect(1 | 2).toBe(3); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: bit xor',
      code: "it('a', () => { expect(1 ^ 3).toBe(2); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: identical',
      code: "it('a', () => { expect(1 === 1).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: not identical',
      code: "it('a', () => { expect(1 !== 2).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: loosely equal',
      code: "it('a', () => { expect(1 == '1').toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: loosely unequal',
      code: "it('a', () => { expect(1 != 2).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: less',
      code: "it('a', () => { expect(1 < 2).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: less or equal',
      code: "it('a', () => { expect(1 <= 2).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: greater',
      code: "it('a', () => { expect(2 > 1).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: greater or equal',
      code: "it('a', () => { expect(2 >= 1).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: and',
      code: "it('a', () => { expect(true && false).toBe(false); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: and short circuit',
      code: "it('a', () => { expect(false && x).toBe(false); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: or',
      code: "it('a', () => { expect(false || 1).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: or short circuit',
      code: "it('a', () => { expect(1 || x).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: nullish',
      code: "it('a', () => { expect(null ?? 2).toBe(2); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: nullish short circuit',
      code: "it('a', () => { expect(0 ?? x).toBe(0); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: unary plus',
      code: "it('a', () => { expect(+'1').toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: unary minus',
      code: "it('a', () => { expect(-1).toBe(-1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: not',
      code: "it('a', () => { expect(!0).toBe(true); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: typeof',
      code: "it('a', () => { expect(typeof 1).toBe('number'); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: void',
      code: "it('a', () => { expect(void 0).toBe(undefined); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'constant folding: template',
      code: "it('a', () => { expect(`a`).toBe('a'); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a chain of consts',
      code: "it('a', () => { const a = 1; const b = a; expect(b).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'loose deepEqual on primitives',
      code: "import assert from 'assert';\nit('a', () => { assert.deepEqual(1, '1'); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'the expect package',
      code: "import expect from 'expect';\nit('a', () => { expect(1).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a soft expectation',
      code: "it('a', () => { expect.soft(1).toBe(1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'the strict namespace',
      code: "import assert from 'node:assert';\nit('a', () => { assert.strict.equal(1, 1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'the strict export',
      code: "import { strict as assert } from 'node:assert';\nit('a', () => { assert.equal(1, 1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a uvu assertion',
      code: "import { equal } from 'uvu/assert';\nit('a', () => { equal(1, 1); });",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a negated node identity check',
      code: "import assert from 'node:assert';\nassert.notStrictEqual(x, []);",
      errors: [
        {
          messageId: 'freshIdentity',
          suggestions: [
            {
              messageId: 'useDeep',
              output:
                "import assert from 'node:assert';\nassert.notDeepStrictEqual(x, []);",
            },
          ],
        },
      ],
    },
    {
      name: 'a negated chai identity check',
      code: "import { assert, expect } from 'chai';\nassert.notStrictEqual(x, {});",
      errors: [
        {
          messageId: 'freshIdentity',
          suggestions: [
            {
              messageId: 'useDeep',
              output:
                "import { assert, expect } from 'chai';\nassert.notDeepEqual(x, {});",
            },
          ],
        },
      ],
    },
    {
      name: 'a negated cypress identity check',
      code: "cy.wrap(x).should('not.equal', []);",
      errors: [
        {
          messageId: 'freshIdentity',
          suggestions: [
            {
              messageId: 'useDeep',
              output: "cy.wrap(x).should('not.deep.equal', []);",
            },
          ],
        },
      ],
    },
    {
      name: 'a chai strict comparison of literals',
      code: "import { assert, expect } from 'chai';\nexpect(1).to.equal(1);",
      errors: [{ messageId: 'trivial' }],
    },
    {
      name: 'a bare assert',
      code: "import assert from 'node:assert';\nassert(true);",
      errors: [{ messageId: 'trivial' }],
    },
  ],
});
