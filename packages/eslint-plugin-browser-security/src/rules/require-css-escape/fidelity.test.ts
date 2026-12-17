/**
 * require-css-escape: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/require_css_escape.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireCssEscape } from './index';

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

describe('require-css-escape fidelity', () => {
  ruleTester.run('model contract', requireCssEscape, {
    valid: [
      {
        name: "allowed: document.querySelector('#a');",
        code: "document.querySelector('#a');",
      },
      {
        name: 'allowed: document.querySelector(`#${CSS.escape(id)}`);',
        code: 'document.querySelector(`#${CSS.escape(id)}`);',
      },
    ],
    invalid: [
      {
        name: 'flagged: document.querySelector(`#${id + 1}`);',
        code: 'document.querySelector(`#${id + 1}`);',
        errors: [{ messageId: 'requireCssEscape' }],
      },
      {
        name: "flagged: document.querySelector('#' + other.escape(id));",
        code: "document.querySelector('#' + other.escape(id));",
        errors: [{ messageId: 'requireCssEscape' }],
      },
    ],
  });
});
