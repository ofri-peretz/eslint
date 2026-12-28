/**
 * no-ssrf — a guard counts only when it is about the value that reaches the
 * call and runs before it in the same function; a fixed origin with every
 * request value encoded behind it is not SSRF.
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

const report = [{ messageId: 'ssrfVulnerability' as const }];

const UNRELATED = {
  'new URL of a literal': "const base = new URL('https://api.example.com');",
  'an includes() call': "const known = NAMES.includes('admin');",
  'a startsWith() call': "const isApi = route.startsWith('/api');",
  'a throw': "if (!process.env.KEY) throw new Error('no key');",
};

describe('no-ssrf value guards', () => {
  ruleTester.run('unrelated statements are not guards', noSsrf, {
    valid: [],
    invalid: [
      ...Object.entries(UNRELATED).flatMap(([shape, statement]) => [
        {
          name: `${shape} in the same function does not guard the request`,
          code: `function f(req) { ${statement} return fetch(req.query.u); }`,
          errors: report,
        },
        {
          name: `${shape} in another function does not guard the request`,
          code: `function g() { ${statement} }\nfunction f(req) { return fetch(req.query.u); }`,
          errors: report,
        },
        {
          name: `${shape} at module scope does not guard a request in a handler`,
          code: `${statement}\nfunction f(req) { return fetch(req.query.u); }`,
          errors: report,
        },
      ]),
      {
        name: 'new URL of the request value parses it and checks nothing',
        code: 'function f(req) { const u = new URL(req.query.u); return fetch(u); }',
        errors: report,
      },
      {
        name: 'an allowlist check on another request field does not guard the URL',
        code: "function f(req) { if (!NAMES.includes(req.query.name)) throw new Error('x'); return fetch(req.query.u); }",
        errors: report,
      },
      {
        name: 'a check on another destructured field does not guard the URL',
        code: 'function f(req) { const { a, u } = req.query; if (!NAMES.includes(a)) return; return fetch(u); }',
        errors: report,
      },
      {
        name: 'a check on another field taken by a quoted name does not guard the URL',
        code: "function f(req) { const { 'a': name, 'u': target } = req.query; if (!NAMES.includes(name)) return; return fetch(target); }",
        errors: report,
      },
      {
        name: 'a check on another field taken by a computed name does not guard the URL',
        code: 'function f(req) { const { [`${A}`]: name, [`${B}`]: target } = req.query; if (!NAMES.includes(name)) return; return fetch(target); }',
        errors: report,
      },
      {
        name: 'a presence test is not a check of the value',
        code: "function f(req) { if (!req.query.u) throw new Error('missing'); return fetch(req.query.u); }",
        errors: report,
      },
      {
        name: 'a check that neither returns nor throws does not guard what follows it',
        code: 'function f(req) { if (!HOSTS.includes(req.query.u)) log(); return fetch(req.query.u); }',
        errors: report,
      },
      {
        name: 'a check after the request is too late',
        code: "function f(req) { fetch(req.query.u); if (!HOSTS.includes(req.query.u)) throw new Error('x'); }",
        errors: report,
      },
      {
        name: 'a check in the enclosing function does not guard a callback',
        code: 'function f(req) { if (!HOSTS.includes(req.query.u)) return; return () => fetch(req.query.u); }',
        errors: report,
      },
      {
        name: 'a check of another body field does not guard a field named href',
        code: 'function f(req) { if (!NAMES.has(req.body.name)) return; return fetch(req.body.href); }',
        errors: report,
      },
      {
        name: 'a check of another field does not guard a destructured href',
        code: 'function f(req) { const { href, name } = req.body; if (!NAMES.has(name)) return; return fetch(href); }',
        errors: report,
      },
      {
        name: 'a host check on one URL does not guard the href of another',
        code: 'function f(req) { const a = new URL(req.query.a); const b = new URL(req.query.b); if (!HOSTS.has(a.hostname)) return; return fetch(b.href); }',
        errors: report,
      },
      {
        name: 'a check on the href of circular locals does not guard the URL',
        code: 'function f(req) { const a = b; const b = a; if (!HOSTS.has(a.href)) return; return fetch(req.query.u); }',
        errors: report,
      },
      {
        name: 'a check of a constant does not guard the URL',
        code: "const KIND = 'k'; function f(req) { if (!KINDS.includes(KIND)) return; return fetch(req.query.u); }",
        errors: report,
      },
      {
        name: 'a check of a looked-up value does not guard the URL it came from',
        code: 'function f(req) { const row = table.find(req.query.u); if (!ROWS.has(row)) return; return fetch(req.query.u); }',
        errors: report,
      },
      {
        name: 'a check of a field picked at run time does not guard the URL',
        code: 'function f(req, field) { if (!NAMES.includes(req.query[field])) return; return fetch(req.query.u); }',
        errors: report,
      },
      {
        name: 'a conversion in a condition checks nothing',
        code: 'function f(req) { if (!String(req.query.u)) return; return fetch(req.query.u); }',
        errors: report,
      },
      {
        name: 'a method picked at run time is not known to check',
        code: 'function f(req, method) { if (!HOSTS[method](req.query.u)) return; return fetch(req.query.u); }',
        errors: report,
      },
      {
        name: 'a comparison of unrelated values does not guard the URL',
        code: "function f(req, mode) { if (mode !== 'on' || LEVEL !== 1 || CONFIG[mode] !== 2) return; return fetch(req.query.u); }",
        errors: report,
      },
      {
        name: 'locals defined by each other are followed without looping',
        code: 'function f(req) { const a = b; const b = a; if (a) return; if (HOSTS.has(a)) return; return fetch(req.query.u); }',
        errors: report,
      },
    ],
  });

  ruleTester.run('allowed-hosts checks on the value', noSsrf, {
    valid: [
      {
        name: 'a host check on a parsed URL guards its href',
        code: "async function f(req) { const target = new URL(req.query.url); if (target.protocol !== 'https:' || !ALLOWED_HOSTS.has(target.hostname)) throw new Error('host not allowed'); return await fetch(target.href); }",
      },
      {
        name: 'a host check guards an href destructured from the same URL',
        code: 'function f(req) { const { href, hostname } = new URL(req.query.u); if (!HOSTS.has(hostname)) return; return fetch(href); }',
      },
      {
        name: 'a host check guards the href of a URL.parse result held in an alias',
        code: 'function f(req) { const parsed = URL.parse(req.query.u); const target = parsed; if (!HOSTS.has(target.hostname)) return; return fetch(target.href); }',
      },
      {
        name: 'a parsed hostname checked against a list that throws is a guard',
        code: "function f(req) { const url = new URL(req.query.u); if (!HOSTS.includes(url.hostname)) throw new Error('x'); return fetch(url); }",
      },
      {
        name: 'a hostname inequality that returns is a guard',
        code: "function f(req) { const url = new URL(req.query.u); if (url.hostname !== 'api.example.com') return; return fetch(req.query.u); }",
      },
      {
        name: 'a hostname alias checked against a set is a guard',
        code: 'function f(req) { const target = req.query.u; const { hostname } = new URL(target); if (!HOSTS.has(hostname)) { return null; } return fetch(target); }',
      },
      {
        name: 'an origin comparison that throws is a guard',
        code: "function f(req) { if (new URL(req.query.u).origin !== ORIGIN) throw new Error('x'); return fetch(req.query.u); }",
      },
      {
        name: 'the ternary form on a parsed hostname is a guard',
        code: 'function f(req) { const url = new URL(req.query.u); return HOSTS.has(url.hostname) ? fetch(url) : null; }',
      },
      {
        name: 'a custom predicate on the parsed hostname guards the ternary',
        code: 'function f(req) { return isPermitted(new URL(req.query.u).hostname) ? fetch(req.query.u) : null; }',
      },
      {
        name: 'the else branch of a negated allowlist check is guarded',
        code: 'function f(req) { if (!HOSTS.has(req.query.u)) { log(); } else { return fetch(req.query.u); } }',
      },
      {
        name: 'the else branch of a blocklist check is guarded',
        code: 'function f(req) { if (BLOCKED.has(req.query.u)) { log(); } else { return fetch(req.query.u); } }',
      },
      {
        name: 'the alternate of a private-address ternary is guarded',
        code: 'function f(req) { return isPrivate(new URL(req.query.u).hostname) ? null : fetch(req.query.u); }',
      },
      {
        name: 'the else branch of a hostname inequality is guarded',
        code: "function f(req) { const url = new URL(req.query.u); if (url.hostname !== 'api.example.com') { log(); } else { return fetch(url); } }",
      },
      {
        name: 'a node:assert of an allowlist check is a guard',
        code: "import assert from 'node:assert';\nfunction f(req) { assert(HOSTS.has(req.query.u)); return fetch(req.query.u); }",
      },
      {
        name: 'a check of a string copy of the value is a guard',
        code: 'function f(req) { const target = String(req.query.u); if (!HOSTS.has(target)) return; return fetch(req.query.u); }',
      },
      {
        name: 'a destructured hostname compared to a literal is a guard',
        code: "function f(req) { const { hostname } = new URL(req.query.u); if (hostname !== 'api.example.com') return; return fetch(req.query.u); }",
      },
      {
        name: 'a hostname held in a local and compared is a guard',
        code: "function f(req) { const host = new URL(req.query.u).hostname; if (host !== 'api.example.com') return; return fetch(req.query.u); }",
      },
      {
        name: 'a check of a field picked at run time guards that field',
        code: 'function f(req, field) { if (!HOSTS.has(req.query[field])) return; return fetch(req.query[field]); }',
      },
      {
        name: 'a check of a value destructured by a quoted name is a guard',
        code: "function f(req) { const { 'u': target } = req.query; if (!HOSTS.has(target)) return; return fetch(target); }",
      },
      {
        name: 'a check of the value guards its trimmed form',
        code: 'function f(req) { if (!HOSTS.has(req.query.u)) return; return fetch(req.query.u.trim()); }',
      },
      {
        name: 'a predicate given the value in an options object is a guard',
        code: 'function f(req) { if (!isPermitted({ url: req.query.u })) return; return fetch(req.query.u); }',
      },
      {
        name: 'a predicate built by another call is a guard',
        code: 'function f(req) { if (!allow(HOSTS)(req.query.u)) return; return fetch(req.query.u); }',
      },
      {
        name: 'a validation method in a condition is a guard',
        code: 'function f(req) { if (!validator.isValidUrl(req.query.u)) return; return fetch(req.query.u); }',
      },
    ],
    invalid: [],
  });

  ruleTester.run('a fixed origin with encoded request values', noSsrf, {
    valid: [
      {
        name: 'an encoded path segment behind a literal host is not SSRF',
        code: 'fetch(`https://api.example.com/items/${encodeURIComponent(req.params.id)}`);',
      },
      {
        name: 'the concatenated spelling with an encoded query is not SSRF',
        code: "fetch('https://api.example.com/s?q=' + encodeURIComponent(req.query.q));",
      },
      {
        name: 'a constant base and an encoded value bound to a local are not SSRF',
        code: "const BASE = 'https://api.example.com';\nfunction f(req) { const id = encodeURIComponent(req.params.id); return fetch(`${BASE}/items/${id}`); }",
      },
      {
        name: 'a long concatenation with every value encoded is not SSRF',
        code: "fetch('https://api.example.com/' + encodeURIComponent(req.params.a) + '/b/' + encodeURIComponent(req.params.c) + '/d/' + encodeURIComponent(req.params.e) + '/f/' + encodeURIComponent(req.params.g) + '/h');",
      },
    ],
    invalid: [
      {
        name: 'an unencoded request value in the path is reported',
        code: 'fetch(`https://api.example.com/items/${req.params.id}`);',
        errors: report,
      },
      {
        name: 'one unencoded value beside an encoded one is reported',
        code: 'fetch(`https://api.example.com/${encodeURIComponent(req.params.a)}/${req.params.b}`);',
        errors: report,
      },
      {
        name: 'an unencoded value after arithmetic is reported',
        code: "fetch('https://api.example.com/' + (page - 1) + '/' + req.params.id);",
        errors: report,
      },
      {
        name: 'an encoded request value in the host is reported',
        code: 'fetch(`https://${encodeURIComponent(req.query.h)}/items`);',
        errors: report,
      },
      {
        name: 'an encoded value that extends a literal host is reported',
        code: 'fetch(`https://api.example.com${encodeURIComponent(req.query.h)}`);',
        errors: report,
      },
      {
        name: 'a local function named encodeURIComponent encodes nothing',
        code: 'const encodeURIComponent = (v) => v;\nfetch(`https://api.example.com/${encodeURIComponent(req.params.id)}`);',
        errors: report,
      },
    ],
  });
});
