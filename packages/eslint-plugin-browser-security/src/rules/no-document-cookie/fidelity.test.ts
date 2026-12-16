/**
 * no-document-cookie: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/no_document_cookie.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noDocumentCookie } from './index';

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

describe('no-document-cookie fidelity', () => {
  ruleTester.run('model contract', noDocumentCookie, {
    valid: [
      {
        name: 'allowed: const c = document.cookie;',
        code: 'const c = document.cookie;',
      },
      { name: "allowed: other.cookie = 'a=1';", code: "other.cookie = 'a=1';" },
    ],
    invalid: [
      {
        name: "flagged: document.cookie = 'a=1';",
        code: "document.cookie = 'a=1';",
        errors: [{ messageId: 'documentCookie' }],
      },
    ],
  });
});
