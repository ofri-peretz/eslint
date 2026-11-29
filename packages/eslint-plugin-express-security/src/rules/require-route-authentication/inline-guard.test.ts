/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * An inline `app.use((req, res, next) => ...)` that hands the request to a
 * guard is router-wide authentication.
 *
 * Shape from actualbudget/actual `app-sync.ts`: one arrow middleware picks
 * between the API-key check and `validateSessionMiddleware(req, res, next)`,
 * so all eight critical routes below it were reported. The arrow has no name;
 * the proof is the request parameter passed on to an auth-shaped callee.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireRouteAuthentication } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'script' },
});

const ROUTE = `app.post('/user-get-key', (req, res) => res.send('x'));`;

describe('require-route-authentication: inline guard middleware', () => {
  ruleTester.run('require-route-authentication', requireRouteAuthentication, {
    valid: [
      {
        name: 'arrow app.use delegating (req, res, next) to a session guard',
        code: `app.use((req, res, next) => {
          if (!req.path.startsWith('/k')) return validateSessionMiddleware(req, res, next);
          next();
        });
        ${ROUTE}`,
      },
      {
        name: 'function expression delegating to a guard',
        code: `app.use(function (request, res, next) { return requireAuth(request, res, next); });
        ${ROUTE}`,
      },
      {
        name: 'guard on a member callee',
        code: `app.use((req, res, next) => { guards.authenticate(req, res, next); });
        ${ROUTE}`,
      },
      {
        name: 'guard declared after the route still suppresses it',
        code: `${ROUTE}
        app.use((req, res, next) => validateSession(req, res, next));`,
      },
      {
        name: 'guard on the route chain itself',
        code: `app.post('/user-get-key', (req, res, next) => checkToken(req, res, next), (req, res) => res.send('x'));`,
      },
    ],
    invalid: [
      {
        name: 'guard call deferred to a nested callback',
        code: `app.use((req, res, next) => {
          setTimeout(() => validateSession(req, res, next), 0);
          next();
        });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'inline middleware that never calls a guard',
        code: `app.use((req, res, next) => { console.log(req.path); next(); });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'auth-shaped call that does not receive the request',
        code: `app.use((req, res, next) => { logAuthAttempt('x'); next(); });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'request passed to a non-auth callee',
        code: `app.use((req, res, next) => { audit(req); next(); });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'a different identifier than the request parameter is passed',
        code: `app.use((req, res, next) => { requireAuth(other, res, next); });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'middleware without a request parameter',
        code: `app.use(() => { requireAuth(); });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'middleware without a request parameter that passes an identifier',
        code: `app.use(() => { requireAuth(token); });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'destructured request parameter is not proof',
        code: `app.use(({ headers }, res, next) => { requireAuth(headers, res, next); });
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
      {
        name: 'path-scoped inline guard still does not cover other paths',
        code: `app.use('/public', (req, res, next) => requireAuth(req, res, next));
        ${ROUTE}`,
        errors: [{ messageId: 'missingAuthentication' }],
      },
    ],
  });
});
