---
title: no-user-controlled-redirect
description: 'Disallow res.redirect() with values directly from req.query / req.body / req.params'
tags: ['security', 'express']
category: security
severity: high
cwe: CWE-601
autofix: false
---

> Disallow `res.redirect()` with values taken directly from `req.query` / `req.body` / `req.params`

<!-- @rule-summary -->

Disallow res.redirect() with values directly from req.query / req.body / req.params
<!-- @/rule-summary -->

**Severity:** 🔴 High
**CWE:** [CWE-601](https://cwe.mitre.org/data/definitions/601.html)

## Rule Details

`res.redirect(req.query.url)` is an open redirect: the attacker chooses the
destination, and the victim sees your trusted domain in the link they clicked.
Open redirects are a standard phishing primitive and an OAuth token-leak vector.

The rule flags a redirect whose argument comes from a user-controlled request
object (`req.query`, `req.body`, `req.params`). Validation only counts when it
guards **the same value being redirected** — checking `req.query.a` and then
redirecting `req.query.b` is still flagged, because the checked value and the
redirected value are different sources.

A handler that is defined in one module and registered in another is covered too. A file with no `express`
import and no `app.get('/x', …)` of its own is read as Express when it exports a `(req, res)` function that calls
`res.redirect`, `res.render`, `res.sendStatus` or `res.sendFile`
(`module.exports.redirect = function (req, res) { … }`, `exports.x = …`, `export function x(req, res)`). Fastify
(`request, reply`), Koa (`ctx`), an unexported helper, a `node:http` listener that only calls `res.end` or
`res.writeHead`, and a default export (the shape of a Next.js API route) do not open the gate.

## Examples

### ❌ Incorrect

```js
app.get('/go', (req, res) => {
  res.redirect(req.query.returnTo);
  res.redirect(302, req.query.returnTo); // status-first form: same sink
});
```

```js
// Validating one key and redirecting another is NOT validation.
app.get('/go', (req, res) => {
  if (new URL(req.query['a']).host !== 'example.com')
    return res.sendStatus(400);
  res.redirect(req.query['b']);
});
```

### ✅ Correct

```js
res.redirect('/dashboard');
res.redirect(301, '/login');
```

```js
// Allowlist the target, then redirect a value you constructed.
const ALLOWED = new Map([
  ['docs', '/docs'],
  ['home', '/'],
]);
app.get('/go', (req, res) => {
  res.redirect(ALLOWED.get(req.query.to) ?? '/');
});
```

## Configuration Examples

### Basic Usage

```js
// eslint.config.js
{
  rules: {
    'express-security/no-user-controlled-redirect': 'error',
  },
}
```

## Options

| Option            | Type       | Default                      | Description                                                       |
| ----------------- | ---------- | ---------------------------- | ----------------------------------------------------------------- |
| `responseNames`   | `string[]` | `["res","response","reply"]` | Names of the response object, ignoring case. Replaces the default |
| `requestNames`    | `string[]` | `["req","request","ctx"]`    | Names of the request object, ignoring case. Replaces the default  |
| `responseObjects` | `string[]` | —                            | Additional response object names (e.g. ["reply"] for Fastify)     |
| `requestObjects`  | `string[]` | —                            | Additional request object names                                   |

## When Not To Use It

An internal admin tool where every user already holds full trust in the
redirect targets. Even then, prefer the allowlist — it costs three lines.

## Related Rules

- [`no-host-header-in-links`](./no-host-header-in-links) — the same trust
  problem for URLs built from `req.headers.host`
