/**
 * Tests for no-ssrf rule
 * Security: CWE-918 - Server-Side Request Forgery (SSRF)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSsrf } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

/**
 * The pre-inversion contract: a URL argument reports because its identifier is
 * NAMED like user input (`url`, `endpoint`, `targetUrl`).
 *
 * Measured on the 8-repo corpus that produced 16 findings and no SSRF — every
 * one an HTTP wrapper whose URL parameter is, unavoidably, called `url`. The
 * default now requires the value to trace back to a request object, and the
 * naming logic these cases pin is exercised through the restoring option.
 */
const NAME_ONLY = [{ reportUnresolvedUrls: true }];

describe('no-ssrf', () => {
  describe('Valid - Safe Patterns', () => {
    ruleTester.run('valid - safe requests', noSsrf, {
      valid: [
        // Literal URLs — always safe
        {
          name: 'a fixed host',
          code: 'fetch("https://api.example.com/data");',
        },
        {
          name: 'an imported client called with a fixed host',
          code: 'import axios from "axios";\naxios.get("https://api.stripe.com/charges");',
        },
        {
          name: 'needle called with a fixed URL',
          code: 'import needle from "needle";\nneedle.get("https://api.example.com/data");',
        },
        // Template literal without expressions — safe
        {
          code: 'fetch(`https://api.example.com/data`);',
          name: 'a template literal with no substitutions is a fixed URL',
        },
        // Non-HTTP calls — not relevant
        { code: 'console.log(userUrl);' },
        { code: 'db.query(userInput);' },
        // Test files ignored by default
        {
          code: 'fetch(userUrl);',
          filename: 'api.test.ts',
          options: [{ allowInTests: true }],
        },
        // Variable name doesn't suggest user input
        { code: 'const config = getConfig(); fetch(config);' },
      ],
      invalid: [],
    });
  });

  describe('Invalid - SSRF Vulnerabilities', () => {
    ruleTester.run('invalid - unvalidated dynamic URLs', noSsrf, {
      valid: [],
      invalid: [
        // fetch with user-controlled URL
        {
          name: 'a fetch to a URL the caller controls',
          code: 'fetch(userUrl);',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // axios.get with user-controlled endpoint
        {
          name: 'axios.get with an endpoint identifier is reported when names alone decide',
          code: 'import axios from "axios";\naxios.get(endpoint);',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // needle.get with user-controlled endpoint
        {
          name: 'reports needle.get on a URL from the query string because the caller picks the destination',
          code: 'import needle from "needle";\nneedle.get(req.query.url);',
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // axios.post
        {
          name: 'axios.post with a target identifier is reported when names alone decide',
          code: 'import axios from "axios";\naxios.post(targetUrl, data);',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // http.request
        {
          code: 'import http from "node:http";\nhttp.request(userUrl);',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // got with user URL
        {
          code: 'got(userUrl);',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
      ],
    });
  });

  describe('Benchmark FP/FN Regression', () => {
    ruleTester.run('benchmark regression', noSsrf, {
      valid: [
        // safe_ssrf_allowlist — validated with ALLOWED_HOSTS.includes()
        {
          code: `
            const ALLOWED_HOSTS = ["api.stripe.com", "api.twilio.com"];
            const url = new URL(endpoint);
            if (!ALLOWED_HOSTS.includes(url.host)) {
              throw new Error("Host not allowed");
            }
            fetch(endpoint);
          `,
        },
        // safe_ssrf_block_internal — validated with regex .test()
        {
          code: `
            const url = new URL(userUrl);
            const hostname = url.hostname;
            const internalPatterns = [/^localhost$/i, /^127\\./];
            if (internalPatterns.some((p) => p.test(hostname))) {
              throw new Error("Internal hosts not allowed");
            }
            fetch(userUrl);
          `,
        },
      ],
      invalid: [
        // vuln_ssrf_fetch — fetch with unvalidated user URL
        {
          code: `
            async function vuln_ssrf_fetch(userUrl) {
              const response = await fetch(userUrl);
              return response.json();
            }
          `,
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // vuln_ssrf_axios — axios.get with unvalidated endpoint
        {
          code: `import axios from "axios";

            async function vuln_ssrf_axios(endpoint) {
              return axios.get(endpoint);
            }
          `,
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
      ],
    });
  });

  /**
   * Confirmed FP, 2026-07-31 — benchmarks/corpus/CWE-444/safe/
   * request-default-parser.js. A Node options object is not a URL, and its
   * fields being plain locals is not evidence of user flow. The old gate only
   * ran for Identifier arguments, so every other shape reported unconditionally.
   */
  describe('Benchmark FP — options object with no user-data flow', () => {
    ruleTester.run('CWE-444 safe corpus fixture', noSsrf, {
      valid: [
        // Verbatim from benchmarks/corpus/CWE-444/safe/request-default-parser.js
        {
          code: `import https from "node:https";

            const https = require('https');

            function fetchProfile(host, path, cb) {
              const req = https.request({ host, path, method: 'GET' }, (res) => {
                let body = '';
                res.on('data', (c) => (body += c));
                res.on('end', () => cb(null, body));
              });
              req.on('error', cb);
              req.end();
            }

            module.exports = { fetchProfile };
          `,
        },
        // Same shape, no callback — the options object alone is not a URL
        {
          code: 'import http from "node:http";\nhttp.request({ hostname: host, port, path });',
        },
        // Interpolated path built from locals — no user-input-named identifier
        {
          code: 'function load(id) { return fetch(`https://api.internal/items/${id}`); }',
        },
        // Object literal in a non-URL key holding a local
        {
          code: 'import axios from "axios";\naxios.request({ method: "GET", headers: authHeaders });',
        },
      ],
      invalid: [
        // Still caught: the options object carries a request-sourced URL
        {
          code: 'import https from "node:https";\nhttps.request({ host: req.query.host, path: "/" });',
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Still caught: a url-naming key holding a user-input-named identifier
        {
          code: 'got({ url: targetUrl });',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Still caught: quoted url key
        {
          code: 'got({ "uri": userEndpoint });',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Still caught: URL read straight off the request
        {
          code: 'app.get("/p", (req, res) => fetch(req.query.url));',
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Still caught: template literal interpolating a user-input-named id
        {
          code: 'fetch(`https://${userHost}/data`);',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Still caught: concatenation onto a fixed base
        {
          code: 'fetch("https://proxy/" + userUrl);',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Still caught: new URL(...) wrapping user input
        {
          code: 'import axios from "axios";\naxios.get(new URL(targetUrl, base));',
          options: NAME_ONLY,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Still caught: ctx / event roots
        {
          name: 'fetch(String(userUrl)) is reported when reportUnresolvedUrls is on',
          code: 'fetch(ctx.request.body.feed);',
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        {
          code: 'fetch(event.queryStringParameters.u);',
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
      ],
    });
  });

  // ── The inversion ────────────────────────────────────────────────────────
  // Every `valid` case is a verbatim shape from the 8-repo corpus scan and
  // reported before this change. They are all the same shape: an HTTP wrapper
  // whose URL parameter is called `url`.
  describe('URL-shaped Name Is Not Evidence', () => {
    ruleTester.run('name alone no longer reports', noSsrf, {
      valid: [
        // Shopify/cli .../download-bulk-operation-results.ts:11 and
        // .../github.ts:48 — a wrapper forwarding its own parameter.
        `export async function download(url) { const response = await fetch(url); return response.text(); }`,
        // Shopify/cli .../token-client.ts:55 — same shape, named `endpoint`.
        `async function post(endpoint, body) { return fetch(endpoint, { method: 'POST', body }); }`,
        // okta/okta-signin-widget src/v3/src/util/makeRequest.ts:36.
        `const makeRequest = async (url, init) => fetch(url, init);`,
        // okta/okta-auth-js .../express/oidc-middleware.js:17 — a template
        // built from a config constant, not from a request.
        'const baseUrl = "https://issuer"; const post = https.request(`${baseUrl}/v1/token`, {});',
        // okta/okta-signin-widget .../generate-phone-codes.js:15 — a
        // SCREAMING_SNAKE constant holding a fixed URL.
        `const METADATA_URI = 'https://unicode.org/metadata.json'; axios.get(METADATA_URI);`,
        // Shopify/cli .../app-management-client.ts:458.
        `const TEMPLATE_JSON_URL = 'https://cdn.shopify.com/t.json'; const r = await fetch(TEMPLATE_JSON_URL);`,
      ],
      invalid: [
        // FN CLOSED by the same change. The binding hop means the local no
        // longer has to be *named* like a URL to be caught — provenance is what
        // matters, and `destination` would have been silent before.
        {
          code: `app.get('/proxy', (req, res) => {
                   const destination = req.query.target;
                   return fetch(destination);
                 });`,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
        // Two hops, still traced.
        {
          code: `function proxy(req) {
                   const raw = req.body;
                   const next = raw.callbackUrl;
                   return got(next);
                 }`,
          errors: [{ messageId: 'ssrfVulnerability' }],
        },
      ],
    });
  });
});

/**
 * REGRESSION LOCK — TypeScript casts must not hide taint.
 *
 * `req.query.x` is typed `string | string[] | ParsedQs | undefined` by Express,
 * so a TypeScript handler CANNOT pass it where a string is expected without
 * `as string`. Every taint walker in this repo dispatched on `node.type` and
 * fell through to its null/false default for `TSAsExpression`, so this rule
 * reported NOTHING on TypeScript Express code while its suite stayed green —
 * there was not one cast anywhere in these tests.
 *
 * The cast is erased at compile time and changes no value, so unwrapping it is
 * always sound for provenance. Fixed by `unwrapTypeSyntax` in @interlace/eslint-devkit.
 *
 * This block FAILS on the pre-fix rule. Verify with:
 *   git stash && npx vitest run <this file>   # expect a failure
 */
ruleTester.run('no-ssrf-ts-cast-taint', noSsrf, {
  valid: [`const r = await fetch('https://api.example.com/health' as string);`],
  invalid: [
    {
      code: `app.get('/proxy', async (req, res) => { const r = await fetch(req.query.url as string); res.send(await r.text()); });`,
      errors: [{ messageId: 'ssrfVulnerability' }],
    },
  ],
});

/**
 * Every guard below sits in front of a URL read straight off the request, so
 * each `valid` case would report if the guard were not recognised. The older
 * guard cases guard a bare parameter that the default options never report,
 * so they held whatever the validation walker did.
 */
describe('validation guards in front of a request-sourced URL', () => {
  ruleTester.run('guards', noSsrf, {
    valid: [
      {
        name: 'a guard at module scope is scanned like one in a function body',
        code: `const parsed = new URL(req.query.url);
               if (!ALLOWED_HOSTS.has(parsed.hostname)) throw new Error('x');
               await fetch(parsed);`,
      },
      {
        name: 'a validateUrl call before the request is a guard',
        code: `function forward(req) {
                 validateUrl(req.query.url);
                 return fetch(req.query.url);
               }`,
      },
      {
        name: 'an isValidUrl if-test guards the request inside it',
        code: `function forward(req) {
                 if (isValidUrl(req.query.url)) { return fetch(req.query.url); }
               }`,
      },
      {
        name: 'an allowlist includes() if-test guards the request',
        code: `function forward(req) {
                 if (ALLOWED_URLS.includes(req.query.url)) return fetch(req.query.url);
               }`,
      },
      {
        name: 'an allowlist Set has() check before the request is a guard',
        code: `function forward(req) {
                 const target = req.query.url;
                 const allowed = ALLOWED_TARGETS.has(target);
                 if (allowed) return fetch(target);
               }`,
      },
      {
        name: 'a startsWith() prefix check guards the request',
        code: `function forward(req) {
                 if (req.query.url.startsWith('https://api.partner.example/')) return fetch(req.query.url);
               }`,
      },
      {
        name: 'a regex test() guards the request',
        code: `function forward(req) {
                 if (/^https:\\/\\/api\\.partner\\.example\\//.test(req.query.url)) return fetch(req.query.url);
               }`,
      },
      {
        name: 'an allowlist some() guards the request whatever its callback does',
        code: `function forward(req) {
                 if (TRUSTED_ORIGINS.some((origin) => req.query.url.indexOf(origin) === 0)) return fetch(req.query.url);
               }`,
      },
      {
        name: 'a hostname === literal guards the request',
        code: `function forward(req) {
                 const parsed = new URL(req.query.url);
                 if (parsed.hostname === 'api.partner.example') return fetch(req.query.url);
               }`,
      },
      {
        name: 'a host == literal guards the request',
        code: `function forward(req) {
                 const parsed = new URL(req.query.url);
                 if (parsed.host == 'api.partner.example') return fetch(req.query.url);
               }`,
      },
      {
        name: 'a literal === hostname guards the request',
        code: `function forward(req) {
                 const parsed = new URL(req.query.url);
                 if ('api.partner.example' === parsed.hostname) return fetch(req.query.url);
               }`,
      },
      {
        name: 'a literal === host guards the request',
        code: `function forward(req) {
                 const parsed = new URL(req.query.url);
                 if ('api.partner.example' === parsed.host) return fetch(req.query.url);
               }`,
      },
      {
        name: 'a guard clause that throws before the request is a guard',
        code: `function forward(req) {
                 const target = req.query.url;
                 if (!isPermitted(target)) throw new Forbidden('target not allowed');
                 return fetch(target);
               }`,
      },
      {
        name: 'a request in a test file is skipped by default',
        code: 'fetch(req.query.url);',
        filename: 'proxy.test.ts',
      },
    ],
    invalid: [
      {
        name: 'a URL only parsed with new URL in the handler is not checked',
        code: `app.get('/preview', (req, res) => {
                 const parsed = new URL(req.query.url);
                 return fetch(parsed);
               });`,
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      {
        name: 'a hostname inequality is a denylist, not a guard',
        code: `function forward(req, parsed) {
                 if (parsed.hostname !== 'localhost') return fetch(req.query.url);
               }`,
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      {
        name: 'allowInTests: false reports a request in a test file',
        code: 'fetch(req.query.url);',
        filename: 'proxy.test.ts',
        options: [{ allowInTests: false }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      {
        name: 'a URL aliased through six locals still traces to the request',
        code: `function forward(req) {
                 const a = req.query.url; const b = a; const c = b;
                 const d = c; const e = d; const f = e;
                 return fetch(f);
               }`,
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
    ],
  });
});

/**
 * A `var` may read itself in its own initializer — it is hoisted, so
 * `var target = target + '/v1'` is legal and reads `undefined`. Each shape
 * below sends the provenance walk back to the same binding through a
 * different node type; the depth cap is what ends it.
 */
describe('self-referencing var initializers terminate', () => {
  ruleTester.run('cycles', noSsrf, {
    valid: [
      {
        name: 'a var concatenated onto itself',
        code: "var target = target + '/v1'; fetch(target);",
      },
      {
        name: 'a var appended to a base',
        code: "var path = '/api' + path; fetch(path);",
      },
      {
        name: 'a var interpolated into its own template',
        code: 'var base = `${base}/v1`; fetch(base);',
      },
      {
        name: 'a var passed through a call in its own initializer',
        code: 'var link = String(link); fetch(link);',
      },
      {
        name: 'a var read through its own member',
        code: 'var cfg = cfg.upstream; fetch(cfg);',
      },
      {
        name: 'a var whose options object reads itself',
        code: 'var opts = { headers: opts.headers }; got(opts);',
      },
      {
        name: 'a var cast inside its own initializer',
        code: "var target = 'https://' + (target as string); fetch(target);",
      },
    ],
    invalid: [],
  });
});

describe('guard shapes and client spellings found by mutation testing', () => {
  ruleTester.run('mutation-found gaps', noSsrf, {
    valid: [
      {
        // @found mutation testing
        name: 'FP: an allowlist check in a ternary test guards the request in its branch',
        code: `function forward(req) {
                 const target = req.query.url;
                 return ALLOWED_TARGETS.has(target) ? fetch(target) : null;
               }`,
      },
      {
        name: 'a bracket-spelled allowlist method is still a guard',
        code: `function forward(req) {
                 if (ALLOWED_URLS['includes'](req.query.url)) return fetch(req.query.url);
               }`,
      },
      {
        name: 'a guard ten statements above the call is inside the guard window',
        code: `function forward(req, res) {
                 if (!ALLOWED_URLS.includes(req.query.url)) throw new Forbidden();
                 res.setHeader('x-a', '1'); res.setHeader('x-b', '1'); res.setHeader('x-c', '1');
                 res.setHeader('x-d', '1'); res.setHeader('x-e', '1'); res.setHeader('x-f', '1');
                 res.setHeader('x-g', '1'); res.setHeader('x-h', '1'); res.setHeader('x-i', '1');
                 return fetch(req.query.url);
               }`,
      },
      {
        name: 'a var whose object initializer holds itself',
        code: 'var config = { fallback: config }; got(config);',
      },
    ],
    invalid: [
      {
        // @found mutation testing
        name: 'FN: an inline require of an HTTP module is an HTTP client',
        code: `app.get('/p', (req, res) => { require('https').get(req.query.url, (r) => r.pipe(res)); });`,
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      {
        name: 'a check eleven statements above the call is outside the guard window',
        code: `function forward(req, res) {
                 if (!ALLOWED_URLS.includes(req.query.url)) throw new Forbidden();
                 res.setHeader('x-a', '1'); res.setHeader('x-b', '1'); res.setHeader('x-c', '1');
                 res.setHeader('x-d', '1'); res.setHeader('x-e', '1'); res.setHeader('x-f', '1');
                 res.setHeader('x-g', '1'); res.setHeader('x-h', '1'); res.setHeader('x-i', '1');
                 res.setHeader('x-j', '1');
                 return fetch(req.query.url);
               }`,
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
    ],
  });
});
