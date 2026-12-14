/**
 * no-x-powered-by-header: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/express-security/no_x_powered_by_header.qnt)
 * found no divergence over its full domain; these cases pin its contract: the
 * handling must be on the same app, or helmet must be mounted.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noXPoweredByHeader } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-x-powered-by-header fidelity', () => {
  ruleTester.run('same-app handling', noXPoweredByHeader, {
    valid: [
      {
        name: 'the handled app is the reported app',
        code: `import express from 'express';
const server = express();
server.disable('x-powered-by');`,
      },
    ],
    invalid: [
      {
        name: 'a call on another receiver does not count',
        code: `import express from 'express';
const server = express();
other.disable('x-powered-by');`,
        errors: [{ messageId: 'poweredByHeader' }],
      },
    ],
  });
});
