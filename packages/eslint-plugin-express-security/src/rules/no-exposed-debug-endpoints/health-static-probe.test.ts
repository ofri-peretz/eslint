/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A `/health` route whose inline handler sends only data written in the source
 * is a probe: it has no way to carry the host, configuration, a stack or a
 * dependency's state, which is what makes a route a debug endpoint. Found
 * scanning Store-POS (`app.get('/api/health', ...)` in server/index.js).
 *
 * The exemption is decided by the handler, never by the path: each invalid
 * case below keeps a `/health` path and changes only what the handler does.
 * A `/test` route behind auth middleware is NOT handled: the rule does not
 * model middleware, so those still report.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import { noExposedDebugEndpoints } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});

const report = [{ messageId: 'violationDetected' as const }];
const x = (code: string): string => `import 'express'; ${code}`;

describe('no-exposed-debug-endpoints — static health probe', () => {
  ruleTester.run('health-static-probe', noExposedDebugEndpoints, {
    valid: [
      {
        // @source Store-POS server/index.js:38
        // @found outside-repo adoption scan 2026-11-30
        name: 'FP: /api/health answering a static object',
        code: x(
          "app.get('/api/health', (req, res) => res.json({ status: 'ok' }));",
        ),
      },
      {
        name: 'a block body returning a static status',
        code: x(
          "router.get('/health', (req, res) => { return res.sendStatus(200); });",
        ),
      },
      {
        name: 'a function expression chaining status and send',
        code: x(
          "app.get('/health', function (req, res) { res.status(200).send('OK'); });",
        ),
      },
      {
        name: 'a template without substitution, an array and a bare return',
        code: x(
          "app.get('/health', (req, res) => { res.set('X-Probe', 'yes').json({ up: [true, null, `ok`], n: 1 }); return; });",
        ),
      },
      {
        name: 'the response parameter may be named anything',
        code: x("app.get('/health', (_q, reply) => reply.end());"),
      },
      {
        name: 'a computed spelling of a response method is the same method',
        code: x("app.get('/health', (req, res) => res['json']({ ok: true }));"),
      },
    ],
    invalid: [
      {
        name: 'the handler is not readable: a named function',
        code: x("app.get('/health', probe);"),
        errors: report,
      },
      {
        name: 'a middleware before the handler may respond with anything',
        code: x("app.get('/health', dump, (req, res) => res.sendStatus(200));"),
        errors: report,
      },
      {
        name: 'a handler with no response parameter',
        code: x("app.get('/health', () => {});"),
        errors: report,
      },
      {
        name: 'a destructured response parameter',
        code: x("app.get('/health', (req, { json }) => json({ ok: true }));"),
        errors: report,
      },
      {
        name: 'a response through another object than the parameter',
        code: x("app.get('/health', (req, res) => other.json({ ok: true }));"),
        errors: report,
      },
      {
        name: 'a response chain that starts elsewhere',
        code: x(
          "app.get('/health', (req, res) => other().json({ ok: true }));",
        ),
        errors: report,
      },
      {
        name: 'a method that is not a response method',
        code: x("app.get('/health', (req, res) => res.render('status'));"),
        errors: report,
      },

      {
        name: 'a handler that is a bare call, not a member call',
        code: x("app.get('/health', (req, res) => send({ ok: true }));"),
        errors: report,
      },
      {
        name: 'a handler that is not a call',
        code: x("app.get('/health', (req, res) => res.json);"),
        errors: report,
      },
      {
        name: 'a block statement that is neither a call nor a return',
        code: x(
          "app.get('/health', (req, res) => { if (req.query.full) res.json({}); });",
        ),
        errors: report,
      },
      {
        name: 'a block that reads a variable before answering',
        code: x(
          "app.get('/health', (req, res) => { const body = config; res.json({ ok: true }); });",
        ),
        errors: report,
      },
      {
        name: 'a return of something that is not a response',
        code: x("app.get('/health', (req, res) => { return config; });"),
        errors: report,
      },
      {
        // The path is a name; the handler decides.
        name: 'process.env behind /health',
        code: x("app.get('/health', (req, res) => res.json(process.env));"),
        errors: report,
      },
      {
        name: 'process data behind /api/health',
        code: x(
          "app.get('/api/health', (req, res) => res.json({ up: process.uptime() }));",
        ),
        errors: report,
      },
      {
        name: 'configuration behind /health',
        code: x("app.get('/health', (req, res) => res.json(config));"),
        errors: report,
      },
      {
        name: 'a stack behind /health',
        code: x(
          "app.get('/health', (req, res) => res.send(new Error('x').stack));",
        ),
        errors: report,
      },
      {
        name: 'a template with a substitution',
        code: x("app.get('/health', (req, res) => res.send(`up ${secret}`));"),
        errors: report,
      },
      {
        name: 'a spread inside the object',
        code: x(
          "app.get('/health', (req, res) => res.json({ ok: true, ...config }));",
        ),
        errors: report,
      },
      {
        name: 'a computed key inside the object',
        code: x("app.get('/health', (req, res) => res.json({ [key]: true }));"),
        errors: report,
      },
      {
        name: 'a getter inside the object',
        code: x(
          "app.get('/health', (req, res) => res.json({ get v() { return process.env; } }));",
        ),
        errors: report,
      },
      {
        name: 'a hole in an array',
        code: x("app.get('/health', (req, res) => res.json([, 1]));"),
        errors: report,
      },
      {
        name: 'a non-static element in an array',
        code: x("app.get('/health', (req, res) => res.json([config]));"),
        errors: report,
      },
      {
        name: 'a handler reading a variable of the module',
        code: x(
          "const info = { env: process.env };\napp.get('/health', (req, res) => res.json(info));",
        ),
        errors: report,
      },
      {
        name: 'a static handler on a path that also names a debug route',
        code: x(
          "app.get('/health/debug', (req, res) => res.json({ ok: true }));",
        ),
        errors: report,
      },
      {
        name: 'a static handler on /admin/health',
        code: x(
          "app.get('/admin/health', (req, res) => res.json({ ok: true }));",
        ),
        errors: report,
      },
      {
        name: 'a static handler on a /test route behind auth stays reported (middleware is not modelled)',
        code: x(
          "app.get('/test', requireAuth, (req, res) => res.json({ ok: true }));",
        ),
        errors: report,
      },
      {
        name: 'a private-named method is not the response method of that name',
        code: x(
          "class A { #json() {} m() { app.get('/health', (req, res) => res.#json({ ok: true })); } }",
        ),
        errors: report,
      },
      {
        name: 'a handler followed by another callback',
        code: x("app.get('/health', (req, res) => res.sendStatus(200), tail);"),
        errors: report,
      },
      {
        name: 'a mount with no handler',
        code: x("app.use('/health');"),
        errors: report,
      },
      {
        name: 'a user-written endpoints list is matched as written',
        code: x("app.get('/health', (req, res) => res.json({ ok: true }));"),
        options: [{ endpoints: ['/health'] }],
        errors: report,
      },
    ],
  });
});
