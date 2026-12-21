/**
 * no-session-cookies-on-static-assets: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/express-security/no_session_cookies_on_static_assets.qnt)
 * found no divergence over its full domain; these cases pin its contract: a
 * bare session mount followed by a static mount on the same app is reported.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSessionCookiesOnStaticAssets } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-session-cookies-on-static-assets fidelity', () => {
  ruleTester.run('mount order', noSessionCookiesOnStaticAssets, {
    valid: [
      {
        name: 'a static mount first',
        code: `import express from 'express';
import session from 'express-session';
const app = express();
app.use(express.static('p'));
app.use(session());`,
      },
    ],
    invalid: [
      {
        name: 'a session mount first',
        code: `import express from 'express';
import session from 'express-session';
const app = express();
app.use(session());
app.use(express.static('p'));`,
        errors: [{ messageId: 'sessionBeforeStatic' }],
      },
    ],
  });
});
