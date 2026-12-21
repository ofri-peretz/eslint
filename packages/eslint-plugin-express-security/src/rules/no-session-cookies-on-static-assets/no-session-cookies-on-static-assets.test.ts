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

const ERR = [{ messageId: 'sessionBeforeStatic' as const }];
const head = `import express from 'express';
import session from 'express-session';
const app = express();
`;

describe('no-session-cookies-on-static-assets', () => {
  ruleTester.run(
    'no-session-cookies-on-static-assets',
    noSessionCookiesOnStaticAssets,
    {
      valid: [
        {
          name: 'static mounted before session',
          code:
            head +
            "app.use(express.static('public'));\napp.use(session({ secret: 's' }));",
        },
        {
          name: 'session scoped to a path',
          code:
            head +
            "app.use(session({ secret: 's' }));".replace(
              'app.use(',
              "app.use('/api', ",
            ) +
            "\napp.use(express.static('public'));",
        },
        {
          name: 'session on a different app than the static one',
          code:
            head +
            "const api = express();\napi.use(session({ secret: 's' }));\napp.use(express.static('public'));",
        },
        {
          name: 'a use call with no arguments',
          code: head + "app.use();\napp.use(express.static('public'));",
        },
        {
          name: 'session with no static middleware',
          code: head + "app.use(session({ secret: 's' }));",
        },
        {
          name: 'a session function that is not the package',
          code: `import express from 'express';
import session from './my-session';
const app = express();
app.use(session());
app.use(express.static('public'));`,
        },
      ],
      invalid: [
        {
          name: 'session before express.static',
          code:
            head +
            "app.use(session({ secret: 's' }));\napp.use(express.static('public'));",
          errors: ERR,
        },
        {
          name: 'session held in a variable',
          code:
            head +
            "const sess = session({ secret: 's' });\napp.use(sess);\napp.use(express.static('public'));",
          errors: ERR,
        },
        {
          name: 'renamed import and serve-static',
          code: `import express from 'express';
import sessions from 'express-session';
import serveStatic from 'serve-static';
const app = express();
app.use(sessions({ secret: 's' }));
app.use(serveStatic('public'));`,
          errors: ERR,
        },
        {
          name: 'cookie-session before static under a path',
          code: `const express = require('express');
const cookieSession = require('cookie-session');
const app = express();
app.use(cookieSession({ keys: ['k'] }));
app.use('/assets', express.static('public'));`,
          errors: ERR,
        },
      ],
    },
  );
});
