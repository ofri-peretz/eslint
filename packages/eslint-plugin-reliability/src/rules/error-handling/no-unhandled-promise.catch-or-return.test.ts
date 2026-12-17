/**
 * Behaviours widened to match eslint-plugin-promise's `catch-or-return` suite:
 * a computed `["catch"]` handles like `.catch`, Cypress chains are not promises,
 * an empty `.then` rejection
 * handler swallows rather than handles.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnhandledPromise as rule } from './no-unhandled-promise';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-unhandled-promise — catch-or-return parity (reliability)', () => {
  ruleTester.run('catch-or-return widening', rule, {
    valid: [
      {
        name: 'computed ["catch"] handles the rejection',
        code: 'Promise.resolve(frank)["catch"](jail);',
      },
      {
        name: 'a Cypress chain ending in .then is not a promise',
        code: 'cy.get(".myClass").then(go);',
      },
      {
        name: 'a Cypress chain with a bare .then()',
        code: 'cy.get("button").click().then();',
      },
    ],
    invalid: [
      {
        name: 'empty function as the .then rejection handler',
        code: 'frank().then(a).then(b).then(null, function() { /* why bother */ });',
        errors: [{ messageId: 'unhandledPromise' }],
      },
      {
        name: 'empty onRejected after an empty onFulfilled',
        code: 'frank().then(go).then().then(function() {}, function() { /* why bother */ });',
        errors: [{ messageId: 'unhandledPromise' }],
      },
    ],
  });
});
