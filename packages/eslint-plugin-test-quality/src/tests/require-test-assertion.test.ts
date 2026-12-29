import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as path from 'node:path';
import { afterAll, describe, it } from 'vitest';
import { requireTestAssertion } from '../rules/require-test-assertion';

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

const fixtures = path.join(__dirname, 'fixtures');
const typed = {
  filename: 'file.ts',
  languageOptions: {
    parserOptions: { project: './tsconfig.json', tsconfigRootDir: fixtures },
  },
};

ruleTester.run('require-test-assertion', requireTestAssertion, {
  valid: [
    {
      name: 'a test with an expect asserts',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => { expect(f()).toBe(1); });",
    },
    {
      name: 'a local helper that asserts counts',
      code: "import { expect, it, describe, test } from '@jest/globals';\nconst check = (v) => expect(v).toBe(1);\nit('a', () => { check(f()); });",
    },
    {
      name: 'a skipped test is not required to assert',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit.skip('a', () => { f(); });",
    },
    {
      name: 'a test with node:assert asserts',
      code: "import assert from 'node:assert';\nimport { it } from 'node:test';\nit('a', () => { assert.strictEqual(f(), 1); });",
    },
    {
      name: 'a cypress command chain that asserts counts',
      code: "describe('s', () => { it('a', () => { cy.get('a').should('exist'); }); });",
    },
    {
      name: 'a typed helper found through the checker counts',
      code: "import { expect, it, describe, test } from '@jest/globals';\nclass Page { check() { expect(1).toBe(1); } }\nit('a', () => { new Page().check(); });",
      ...typed,
    },
    {
      name: 'a named callback that asserts',
      code: "const checkRow = (r) => expect(r).toBe(1);\nit('a', () => { rows.forEach(checkRow); });",
    },
    {
      name: 'a chai property assertion',
      code: "it('a', () => { expect(a).to.be.true; });",
    },
    {
      name: 'a should property',
      code: "it('a', () => { a.should.be.ok; });",
    },
    {
      name: 'an error passed to done',
      code: "it('a', (done) => { load((e) => done(e)); });",
    },
    {
      name: 'done as the catch handler',
      code: "it('a', (done) => { load().catch(done); });",
    },
    {
      name: 'done as the rejection handler',
      code: "it('a', (done) => { load().then(f, done); });",
    },
    {
      name: 'done as the error subscriber',
      code: "it('a', (done) => { load().subscribe(f, done); });",
    },
    {
      name: 'done as the observer error',
      code: "it('a', (done) => { load().subscribe({ error: done }); });",
    },
    {
      name: 'a todo test',
      code: "test.todo('a', () => {});",
    },
    {
      name: 'a fixme test',
      code: "test.fixme('a', () => {});",
    },
    {
      name: 'a method that asserts through another method',
      code: "const h = { a() { this.b(); }, b() { expect(1).toBe(1); } };\nit('a', () => { h.a(); });",
      ...typed,
    },
  ],
  invalid: [
    {
      name: 'a test that only calls code proves nothing',
      code: "import { expect, it, describe, test } from '@jest/globals';\nit('a', () => { f(); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a helper that does not assert does not count',
      code: "import { expect, it, describe, test } from '@jest/globals';\nfunction run() { f(); }\nit('a', () => { run(); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a property that is not an assertion',
      code: "it('a', () => { a.ok; });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a recursive helper that never asserts',
      code: "function f() { f(); }\nit('a', () => { f(); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a named callback that never asserts',
      code: "const log = (r) => r;\nit('a', () => { rows.forEach(log); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'an imported value named require',
      code: "const x = require(name); const y = require(5); import z = A.B;\nit('a', () => { save(); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'done without an error',
      code: "it('a', (done) => { done(); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'done passed to another method',
      code: "it('a', (done) => { load().finally(done); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'done passed to a plain function',
      code: "it('a', (done) => { load(done); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'an observer without error',
      code: "it('a', (done) => { load().subscribe({ next: done }); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a computed handler',
      code: "it('a', (done) => { load()[m](done); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a destructured parameter',
      code: "it('a', ({ page }) => { page.go(); });",
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a library method is not followed',
      code: "it('a', () => { [1].push(2); });",
      ...typed,
      errors: [{ messageId: 'noAssertion' }],
    },
    {
      name: 'a recursive method that never asserts',
      code: "const h = { a(): void { h.a(); } };\nit('a', () => { h.a(); });",
      ...typed,
      errors: [{ messageId: 'noAssertion' }],
    },
  ],
});
