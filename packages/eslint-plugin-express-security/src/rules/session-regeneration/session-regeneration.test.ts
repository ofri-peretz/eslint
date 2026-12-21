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

const ERR = [{ messageId: 'noRegeneration' as const }];
const xp = (body: string) => `import express from 'express';\n${body}`;

describe('session-regeneration', () => {
  ruleTester.run('session-regeneration', sessionRegeneration, {
    valid: [
      {
        name: 'identity stored inside the regenerate callback',
        code: xp(`app.post('/login', (req, res) => {
  req.session.regenerate((err) => {
    req.session.userId = 1;
    res.end();
  });
});`),
      },
      {
        name: 'regenerate called before the assignment in the same handler',
        code: xp(`app.post('/login', (request, res) => {
  request.session.regenerate(() => {});
  request.session.user = { id: 1 };
});`),
      },
      {
        name: 'a logout assignment is not a sign-in',
        code: xp(`app.post('/logout', (req, res) => {
  req.session.user = null;
  req.session.loggedIn = false;
});`),
      },
      {
        name: 'an identity key on an object that is not a session',
        code: xp(`app.get('/', (req, res) => {
  req.settings.user = 1;
});`),
      },
      {
        name: 'a plain variable assignment, a regenerate on a non-session and one outside a handler',
        code: xp(`let user;
app.get('/', (req, res) => {
  user = 1;
  cache.regenerate();
});
req.session.regenerate(() => {});`),
      },
      {
        name: 'an assignment outside any request handler',
        code: xp(`req.session.user = 1;`),
      },
      {
        name: 'a key that is not an identity key',
        code: xp(`app.get('/', (req, res) => {
  req.session.views = 1;
});`),
      },
      {
        name: 'a file that is not express',
        code: `import Koa from 'koa';
app.use((ctx) => { ctx.req.session.user = 1; });
function h(req) { req.session.user = 1; }`,
      },
      {
        name: 'a custom identity key list leaves the default key alone',
        code: xp('function h(req) { req.session.user = 1; }'),
        options: [{ identityKeys: ['principal'] }],
      },
    ],
    invalid: [
      {
        name: 'default identity key uid',
        code: xp(`app.post('/login', (req, res) => {
  req.session.uid = 1;
});`),
        errors: ERR,
      },
      {
        name: 'default identity key account',
        code: xp(`app.post('/login', (req, res) => {
  req.session.account = 1;
});`),
        errors: ERR,
      },
      {
        name: 'default identity key accountId',
        code: xp(`app.post('/login', (req, res) => {
  req.session.accountId = 1;
});`),
        errors: ERR,
      },
      {
        name: 'default identity key isLoggedIn',
        code: xp(`app.post('/login', (req, res) => {
  req.session.isLoggedIn = 1;
});`),
        errors: ERR,
      },
      {
        name: 'identity stored with no regeneration',
        code: xp(`app.post('/login', (req, res) => {
  req.session.userId = user.id;
  res.end();
});`),
        errors: ERR,
      },
      {
        name: 'regenerate comes after the assignment',
        code: xp(`app.post('/login', (req, res) => {
  req.session.user = u;
  req.session.regenerate(() => {});
});`),
        errors: ERR,
      },
      {
        name: 'bracket access and a renamed request parameter',
        code: xp(`function login(r, res) {
  r.session['isAuthenticated'] = true;
}`),
        errors: ERR,
      },
      {
        name: 'regenerate in a different handler does not count',
        code: xp(`app.post('/a', (req) => { req.session.regenerate(() => {}); });
app.post('/b', (req) => { req.session.user = 1; });`),
        errors: ERR,
      },
      {
        name: 'configured identity key',
        code: xp('function h(req) { req.session.principal = 1; }'),
        options: [{ identityKeys: ['principal'] }],
        errors: ERR,
      },
    ],
  });
});
