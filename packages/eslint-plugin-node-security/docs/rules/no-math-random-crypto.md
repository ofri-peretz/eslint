---
title: no-math-random-crypto
description: Disallow Math.random() for cryptographic purposes (tokens, keys, secrets, salts, IVs)
tags: ['security', 'cryptography', 'cwe-338', 'nodejs']
category: security
severity: high
cwe: CWE-338
owasp: 'A02:2021'
autofix: false
---

> **Keywords:** Math.random, insecure randomness, CSPRNG, token generation, session id, CWE-338, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-338](https://cwe.mitre.org/data/definitions/338.html)
> **OWASP:** [A02:2021-Cryptographic Failures](https://owasp.org/Top10/A02_2021-Cryptographic_Failures/)

<!-- @rule-summary -->

Disallow Math.random() for cryptographic purposes (tokens, keys, secrets, salts, IVs)

<!-- @/rule-summary -->

Detects `Math.random()` used in a cryptographic context in Node.js code. `Math.random()` is a non-cryptographic PRNG: its output is predictable and must never seed tokens, keys, passwords, salts, IVs, nonces, or session identifiers. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages with fix suggestions.

**🚨 Security rule** | **💡 Provides suggestions** | **⚠️ Set to error in `recommended`**

> Migrated from the deprecated standalone `crypto` plugin into `eslint-plugin-node-security`, which now ships every cryptography rule that plugin had — including this one.

## Rule Details

The rule flags `Math.random()` only when the value flows into a cryptographic context, so benign randomness (shuffles, jitter, sampling, UI) does not trigger it. A context is treated as cryptographic when the result is:

- assigned to a variable or property whose name matches `token`, `key`, `secret`, `password`, `salt`, `iv`, `nonce`, `seed`, `session`, `csrf`, `otp`, `pin`, `auth`, `verify`, etc.; or
- returned from a function whose name suggests credential/token generation.
- passed as the key, IV or salt argument of a `node:crypto` call (`createHmac`, `createCipheriv`, `createDecipheriv`, `createSecretKey`, `pbkdf2(Sync)`, `scrypt(Sync)`, `hkdf(Sync)`). This arm decides by what the callee resolves to, not by any name, so `createHmac('sha256', String(Math.random()))` is reported whatever the value is called.

The value is followed through every local it is relayed into (`const raw = Math.random()…; const padded = raw.padEnd(…); const apiKey = padded;`), however many there are. `Math.random` is recognised in every static spelling — `Math['random']`, ``Math[`random`]``, `globalThis.Math.random`, `const { random } = Math` and `const { ['random']: r } = Math`.

### ❌ Incorrect

```js
function generateSessionToken() {
  return Math.random().toString(36).substring(2); // CWE-338: predictable token
}

const apiKey = Math.random().toString(36);
```

### ✅ Correct

```js
import { randomBytes, randomUUID } from 'node:crypto';

function generateSessionToken() {
  return randomBytes(32).toString('hex');
}

const requestId = randomUUID();

// Non-crypto randomness is fine — not flagged
const j = Math.floor(Math.random() * deck.length);
```

### Security values named by their slot

A value is also a security value when the call it is passed to names the slot with a string literal:
`headers.set('X-SRF-TOKEN', Math.random()...)`, `res.setHeader('X-CSRF-Token', ...)`, `res.cookie('session', ...)`,
`localStorage.setItem('authToken', ...)`, `url.searchParams.set('nonce', ...)`, and `{ 'X-CSRF-Token': ... }`.

`state` is too ordinary a name to decide on its own, so an OAuth `state` is recognised by where the value goes: after
`state=` in a URL, as the value of a `state` query parameter, or in an object that also carries `client_id`,
`redirect_uri`, `response_type`, `scope` or `code_challenge`. `setState(state)` and `{ state }` passed to a renderer are
not reported.

Not reported: a `.sort(() => Math.random() - 0.5)` shuffle, jitter, colours, and keys qualified as `dom`, `element`,
`item`, `list`, `component`, `render`, `color` or `data`.

### Where the draw goes

A draw is a decision, not a value, when every use of it picks an element that already exists (`credentials[Math.floor(Math.random() * credentials.length)]`, stored or returned whole), sets a `setTimeout` / `setInterval` delay, or is compared (`Math.random() < 0.1`). Its binding's name does not matter. A pick from an alphabet (a string, or an array of single characters), a pick appended to a growing value (`token += CHARS[draw]`, a `push`, a callback body) and a draw that is also stored or stringified keep reporting.

## Options

| Option               | Type       | Default                                                                                                                                                                                                                                                      | Description                                                                                              |
| -------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `allowInTests`       | `boolean`  | `true`                                                                                                                                                                                                                                                       | Allow Math.random() in test files. Default: true                                                         |
| `secretWords`        | `string[]` | `["token","tokens","key","keys","secret","secrets","password","passwd","salt","iv","nonce","seed","hash","cipher","auth","session","csrf","otp","pin","code","codes","verify","signature","credential","jwt","encryption","apikey","passphrase","mnemonic"]` | Words that name a security value in this codebase. Replaces the default list.                            |
| `correlationIdWords` | `string[]` | `["request","req","correlation","trace","span","transaction","txn","message","msg","event","job","run","task","batch","element","node","row","record","instance","component","widget","dom","operation","call","invocation","frame","render"]`               | Words that mark a trailing `id` as a correlation id rather than a credential. Replaces the default list. |

```js
{
  "node-security/no-math-random-crypto": ["error", { "allowInTests": false }]
}
```

- `allowInTests` (default `true`) — allows `Math.random()` in `*.test.*` / `*.spec.*` files; set `false` to check test files too.

## When Not To Use

If your codebase never uses `Math.random()` for anything security-sensitive and you want zero overhead, you can disable it — but the context-aware heuristic is designed to stay silent on non-crypto randomness, so leaving it on `error` is recommended.

## Further Reading

- [OWASP — Secure Random Number Generation](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html#secure-random-number-generation)
- [Node.js `crypto.randomBytes()`](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback)
- [CWE-338](https://cwe.mitre.org/data/definitions/338.html)
