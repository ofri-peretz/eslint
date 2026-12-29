import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noCodeAfterDone } from '../rules/no-code-after-done';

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

ruleTester.run('no-code-after-done', noCodeAfterDone, {
  valid: [
    {
      name: 'done() as the last statement ends the test',
      code: "it('a', (done) => { f(); done(); });",
    },
    {
      name: 'a return right after done() ends the branch',
      code: "it('a', (done) => { if (x) { done(); return; } f(done); });",
    },
    {
      name: 'done passed as a value',
      code: "it('a', (done) => { f(done); });",
    },
    {
      name: 'done() in a nested callback ends it',
      code: "it('a', (done) => { f(() => { done(); }); g(); });",
    },
    {
      name: 'return done() skips the rest',
      code: "it('a', (done) => { if (x) return done(); f(done); });",
    },
    {
      name: 'done() at the end of a branch',
      code: "it('a', (done) => { if (x) { done(); } else { f(done); } });",
    },
    {
      name: 'a switch case ending in break',
      code: "it('a', (done) => { switch (x) { case 1: done(); break; default: f(done); } });",
    },
    {
      name: 'a done that is not a test callback',
      code: 'function run(done) { done(); f(); }',
    },
    {
      name: 'done() in a loop body with nothing after it',
      code: "it('a', (done) => { while (x) { done(); } f(); });",
    },
    {
      name: 'a declaration without a value runs nothing',
      code: "it('a', (done) => { done(); var x; });",
    },
    {
      name: 'a constant after done() runs nothing',
      code: "it('a', (done) => { done(); const a = 1; });",
    },
    {
      name: 'a hoisted function after done()',
      code: "it('a', (done) => { done(); function h() {} });",
    },
    {
      name: 'an empty statement block',
      code: "it('a', (done) => { done(); if (x) {} });",
    },
    {
      name: 'a return ends the branch',
      code: "it('a', (done) => { if (x) { done(); return; } f(); });",
    },
    {
      name: 'a continue ends the iteration',
      code: "it('a', (done) => { for (;;) { done(); continue; } });",
    },
    {
      name: 'done() inside an arrow body',
      code: "it('a', (done) => { setTimeout(() => done()); f(); });",
    },
  ],
  invalid: [
    {
      name: 'a statement after done() may run after the test ended',
      code: "it('a', (done) => { done(); expect(x).to.equal(1); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'code after done() in a switch case',
      code: "it('a', (done) => { switch (x) { case 1: done(); f(); break; } });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'done() as an argument of the call before',
      code: "it('a', (done) => { g(done()); h(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'both branches call done()',
      code: "it('a', (done) => { if (a) done(); else done(); f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'a finally block runs after done()',
      code: "it('a', (done) => { try { done(); } finally { f(); } });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'after the catch block',
      code: "it('a', (done) => { try { g(); done(); } catch (e) { done(e); } f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'after a switch that breaks',
      code: "it('a', (done) => { switch (x) { case 1: done(); break; default: g(done); } f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'a fallthrough case',
      code: "it('a', (done) => { switch (x) { case 1: done(); case 2: f(); } });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'the last case falls out of the switch',
      code: "it('a', (done) => { switch (x) { case 1: done(); } f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'a break leaves the loop',
      code: "it('a', (done) => { for (;;) { done(); break; } f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'a call inside a following if',
      code: "it('a', (done) => { done(); if (x) { f(); } });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'a throw after done()',
      code: "it('a', (done) => { done(); throw e; });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'a returned call after done()',
      code: "it('a', (done) => { done(); return f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'an assigned call after done()',
      code: "it('a', (done) => { done(); const a = f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'a finally that runs nothing',
      code: "it('a', (done) => { try { done(); } finally { } f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
    {
      name: 'done() in a declaration',
      code: "it('a', (done) => { const a = done(); f(); });",
      errors: [{ messageId: 'afterDone' }],
    },
  ],
});
