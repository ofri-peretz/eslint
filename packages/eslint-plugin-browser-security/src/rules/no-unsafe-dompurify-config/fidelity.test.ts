/**
 * no-unsafe-dompurify-config: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/no_unsafe_dompurify_config.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnsafeDompurifyConfig } from './index';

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

describe('no-unsafe-dompurify-config fidelity', () => {
  ruleTester.run('model contract', noUnsafeDompurifyConfig, {
    valid: [
      {
        name: 'safe option',
        code: "import DOMPurify from 'dompurify';\nDOMPurify.sanitize(h, { ADD_ATTR: ['target'] });",
      },
      {
        name: 'unsafe option on another module',
        code: "import DOMPurify from './x';\nDOMPurify.sanitize(h, { SANITIZE_DOM: false });",
      },
    ],
    invalid: [
      {
        name: 'unsafe option on the package',
        code: "import DOMPurify from 'dompurify';\nDOMPurify.sanitize(h, { SANITIZE_DOM: false });",
        errors: [{ messageId: 'unsafeConfig' }],
      },
    ],
  });
});
