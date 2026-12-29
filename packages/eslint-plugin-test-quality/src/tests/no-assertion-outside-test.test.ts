import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noAssertionOutsideTest } from '../rules/no-assertion-outside-test';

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

ruleTester.run('no-assertion-outside-test', noAssertionOutsideTest, {
  valid: [
    {
      name: 'an assertion inside a test is in place',
      code: "import { expect, assert } from 'chai';\nit('a', () => { expect(1 + x).to.equal(2); });",
    },
    {
      name: 'an assertion inside a hook is in place',
      code: "import { expect, assert } from 'chai';\ndescribe('s', () => { beforeEach(() => { assert.ok(x); }); });",
    },
    {
      name: 'a helper function may assert for its callers',
      code: "import { expect, assert } from 'chai';\nfunction check(v) { expect(v).to.equal(1); }\nit('a', () => check(1));",
    },
    {
      name: 'a local function called expect is user code',
      code: 'const expect = (v) => v;\nexpect(x);',
    },
    {
      name: 'an expect that is stored is not reported here',
      code: "import { expect, assert } from 'chai';\nconst a = expect(x);",
    },
    {
      name: 'a type level expect',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nexpectTypeOf(x).toEqualTypeOf<number>();",
    },
    {
      name: 'a chai property assertion at module level',
      code: "import { expect, assert } from 'chai';\nexpect(x).to.be.ok;",
    },
    {
      name: 'expect.assertions at module level',
      code: 'expect.assertions(1);',
    },
    {
      name: 'expect.hasAssertions at module level',
      code: 'expect.hasAssertions();',
    },
    {
      name: 'expect.fail at module level',
      code: 'expect.fail();',
    },
    {
      name: 'expect.unreachable at module level',
      code: 'expect.unreachable();',
    },
    {
      name: 'a sinon assertion',
      code: "import sinon from 'sinon';\nsinon.assert.called(spy);",
    },
    {
      name: 'a supertest expectation',
      code: "import request from 'supertest';\nrequest(app).get('/').expect(200);",
    },
    {
      name: 'a should chain',
      code: 'x.should.equal(1);',
    },
    {
      name: 'a context assert',
      code: 't.assert.equal(1, 2);',
    },
    {
      name: 'a CDK template assertion',
      code: "import { Template } from 'aws-cdk-lib/assertions';\ntemplate.hasResourceProperties('a', {});",
    },
    {
      name: 'a chai expect',
      code: "import { expect } from 'chai';\nexpect(1).to.equal(1);",
    },
    {
      name: 'a property assertion',
      code: 'expect(x).to.be.true;',
    },
    {
      name: 'a matcher factory',
      code: 'expect.any(String);',
    },
    {
      name: 'an expect extension',
      code: 'expect.extend({});',
    },
    {
      name: 'a bare expect',
      code: 'expect(1);',
    },
    {
      name: 'a cypress command',
      code: "cy.visit('/');",
    },
    {
      name: 'a sinon stub',
      code: "import sinon from 'sinon';\nsinon.stub();",
    },
    {
      name: 'a supertest request',
      code: "import request from 'supertest';\nrequest(app).get('/');",
    },
    {
      name: 'a should call alone',
      code: 'foo.should();',
    },
    {
      name: 'a CDK template read',
      code: "import { Template } from 'aws-cdk-lib/assertions';\ntemplate.toJSON();",
    },
    {
      name: 'a plain assert namespace',
      code: 't.assert();',
    },
    {
      name: 'a plain property',
      code: 'a.ok;',
    },
    {
      name: 'a computed chain',
      code: 'a[b].true;',
    },
    {
      name: 'a stored assertion',
      code: "describe('a', () => { const a = expect(1).toBe(1); });",
    },
    {
      name: 'an assertion returned by an arrow',
      code: 'const f = (x) => expect(x).toBe(1);',
    },
    {
      name: 'a callback of another call',
      code: 'foo(() => { expect(1).toBe(1); });',
    },
    {
      name: 'an earlier callback of a suite',
      code: "describe('s', () => { expect(1).toBe(1); }, () => {});",
    },
  ],
  invalid: [
    {
      name: 'an assertion at module level never belongs to a test',
      code: "import { expect, assert } from 'chai';\nexpect(x).to.equal(1);\nit('a', () => {});",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'an assertion directly in a describe body runs at collection time',
      code: "import { expect, assert } from 'chai';\ndescribe('s', () => { assert.equal(x, 1); });",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'an awaited module level assertion',
      code: "import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';\nawait expect(x).resolves.toBe(1);",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'a cypress should at module level',
      code: "cy.get('a').should('exist');",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'a cypress and at module level',
      code: "cy.get('a').and('exist');",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'a member read on the chain',
      code: "describe('a', () => { expect(a).to.be.a(1).b; });",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'a call chained on the assertion',
      code: "describe('a', () => { expect(a).toBe(1).then(f); });",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'an awaited assertion at module level',
      code: 'await expect(a).resolves.toBe(1);',
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'a non null assertion on the chain',
      code: "describe('a', () => { expect(a).toBe(1)!; });",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
    {
      name: 'two assertions in one chain are one report',
      code: "describe('a', () => { expect(a).toBe(1).and.toBe(2); });",
      errors: [{ messageId: 'assertionOutsideTest' }],
    },
  ],
});
