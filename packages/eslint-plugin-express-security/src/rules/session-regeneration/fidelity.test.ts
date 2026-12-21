/**
 * session-regeneration: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/express-security/session_regeneration.qnt)
 * found no divergence over its full domain; these cases pin its contract: the
 * regenerate call must come first, in the same handler.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { sessionRegeneration } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('session-regeneration fidelity', () => {
  ruleTester.run('regenerate order', sessionRegeneration, {
    valid: [
      {
        name: 'regenerate first',
        code: `import express from 'express';
function h(req) { req.session.regenerate(() => {}); req.session.user = 1; }`,
      },
    ],
    invalid: [
      {
        name: 'assignment first',
        code: `import express from 'express';
function h(req) { req.session.user = 1; req.session.regenerate(() => {}); }`,
        errors: [{ messageId: 'noRegeneration' }],
      },
    ],
  });
});
