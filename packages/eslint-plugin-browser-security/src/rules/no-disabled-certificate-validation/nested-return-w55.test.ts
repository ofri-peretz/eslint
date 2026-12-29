import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noDisabledCertificateValidation } from './index';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { parser, sourceType: 'module' },
});

ruleTester.run(
  'no-disabled-certificate-validation nested returns',
  noDisabledCertificateValidation,
  {
    valid: [
      {
        name: 'allows a verifier that returns what a nested helper gives it',
        code: 'const o = { checkServerIdentity: function (h, c) { function check() { return new Error(); } return check(); } };',
      },
      {
        name: 'allows a verifier that returns an error from inside a block',
        code: 'const o = { checkServerIdentity: (h, c) => { if (bad(h)) { return new Error(); } } };',
      },
    ],
    invalid: [
      {
        name: 'reports a verifier whose only return of an error is in a helper it never calls',
        code: 'const o = { checkServerIdentity: function () { function unused() { return new Error(); } } };',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      {
        name: 'reports a verifier whose callback returns a value nobody receives',
        code: 'agent.checkServerIdentity = (h, c) => { c.names.forEach((n) => { return n; }); };',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
    ],
  },
);
