/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A route handler gets a WHATWG `Request`, not an Express one: the caller's
 * values are behind `new URL(request.url).searchParams`, `req.nextUrl` and
 * `await req.json()`, and all three reached `fetch` without a finding.
 *
 * Every name below is deliberately not `req` / `request` unless the case is
 * about that spelling: the evidence is the handler's parameter.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe as suite, it, afterAll } from 'vitest';
import * as parser from '@typescript-eslint/parser';

import { noSsrf } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = suite;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
  },
});

const errors = [{ messageId: 'ssrfVulnerability' as const }];
const get = (body: string) => `export async function GET(incoming) { ${body} }`;

suite('no-ssrf — the values of a web Request', () => {
  ruleTester.run('web-request', noSsrf, {
    valid: [
      {
        name: 'the search params of a URL built from configuration',
        code: get(
          "const url = new URL(CONFIG.base); return fetch(url.searchParams.get('u'));",
        ),
      },
      {
        name: 'a URL built from configuration and requested',
        code: get('const url = new URL(CONFIG.base); return fetch(url);'),
      },
      {
        name: 'a host checked against a fixed list',
        code: get(
          "const u = new URL(incoming.url).searchParams.get('u'); if (!['a.example'].includes(new URL(u).hostname)) return; return fetch(u);",
        ),
      },
      {
        name: 'a parsed URL whose host is checked against a fixed set',
        code: get(
          "const target = new URL(incoming.nextUrl.searchParams.get('u')); if (!HOSTS.has(target.hostname)) return; return fetch(target);",
        ),
      },
      {
        name: 'the same parameter read twice, checked on the first read',
        code: get(
          "const q = incoming.nextUrl.searchParams; if (!ALLOWED.includes(q.get('u'))) return; return fetch(q.get('u'));",
        ),
      },
      {
        name: 'a search param with a computed name, checked by the same read',
        code: get(
          'const q = incoming.nextUrl.searchParams; if (!ALLOWED.includes(q.get(KEY))) return; return fetch(q.get(KEY));',
        ),
      },
      {
        name: 'a get with no name, checked by the same read',
        code: get(
          'const q = incoming.nextUrl.searchParams; if (!ALLOWED.includes(q.get())) return; return fetch(q.get());',
        ),
      },
      {
        name: 'the JSON a callback in an object receives, which is not a handler',
        code: 'const hooks = { onReply: async (reply) => fetch((await reply.json()).next) };',
      },
      {
        name: 'search params behind a computed key, which nothing identifies',
        code: get("return fetch(incoming[KEY].searchParams.get('u'));"),
      },
      {
        name: 'a checked field of the JSON body',
        code: get(
          'const body = await incoming.json(); if (!ALLOWED.has(body.url)) return; return fetch(body.url);',
        ),
      },
      {
        name: 'the JSON of a response, which is also a parameter',
        code: 'async function follow(response) { const page = await response.json(); return fetch(page.next); }',
      },
      {
        name: 'the JSON of a parameter annotated as a response',
        code: 'async function follow(r: Response) { return fetch((await r.json()).next); }',
      },
      {
        name: 'the JSON of a parameter whose type is not a plain name',
        code: 'async function follow(r: Request | Response) { return fetch((await r.json()).next); }',
      },
      {
        name: 'the JSON of a response inside a handler',
        code: get(
          'const answer = await fetch(API); const page = await answer.json(); return fetch(page.next);',
        ),
      },
      {
        name: 'the second parameter of a handler is not the request',
        code: 'export async function GET(incoming, extra) { return fetch((await extra.json()).u); }',
      },
      {
        name: 'an exported function that is not an HTTP method',
        code: 'export async function load(source) { return fetch((await source.json()).u); }',
      },
      {
        name: 'a function named GET that is not exported',
        code: 'async function GET(source) { return fetch((await source.json()).u); }',
      },
      {
        name: 'nextUrl of a module-local object',
        code: "const page = make(); fetch(page.nextUrl.searchParams.get('u'));",
      },
      {
        name: 'search params of a class instance that is not a URL',
        code: get(
          "return fetch(new Page(incoming.url).searchParams.get('u'));",
        ),
      },
      {
        name: 'search params of a URL with no argument',
        code: get("return fetch(new URL().searchParams.get('u'));"),
      },
      {
        name: 'a get on something other than search params',
        code: get("return fetch(incoming.store.get('u'));"),
      },
      {
        name: 'a binding defined by itself',
        code: 'const a = b; const b = a; fetch(a.json());',
      },
    ],
    invalid: [
      {
        name: 'a search param of new URL(request.url)',
        code: get("return fetch(new URL(incoming.url).searchParams.get('u'));"),
        errors,
      },
      {
        name: 'a search param of nextUrl',
        code: get("return fetch(incoming.nextUrl.searchParams.get('u'));"),
        errors,
      },
      {
        name: 'a field of the JSON body',
        code: 'export async function POST(incoming) { const body = await incoming.json(); return fetch(body.url); }',
        errors,
      },
      {
        name: 'destructured search params and a local',
        code: get(
          "const { searchParams: q } = new URL(incoming.url); const u = q.get('u'); if (!u) return; return fetch(u);",
        ),
        errors,
      },
      {
        name: 'nextUrl destructured off the request',
        code: get(
          "const { nextUrl } = incoming; return fetch(nextUrl.searchParams.getAll('u')[0]!);",
        ),
        errors,
      },
      {
        name: 'a destructured JSON body in an arrow handler',
        code: 'export const PUT = async (incoming) => { const { url } = await incoming.json(); return fetch(url); };',
        errors,
      },
      {
        name: 'a handler wrapped by a helper',
        code: 'export const POST = withAuth(async (incoming) => fetch((await incoming.json()).url));',
        errors,
      },
      {
        name: 'a helper whose parameter is annotated NextRequest',
        code: 'async function run(r: NextRequest) { const { url } = await r.json(); return fetch(url); }',
        errors,
      },
      {
        name: 'a search param inside a template',
        code: get(
          "return fetch(`https://${incoming.nextUrl.searchParams.get('h')}/x`);",
        ),
        errors,
      },
      {
        name: 'a check on a different search param',
        code: get(
          "const q = incoming.nextUrl.searchParams; if (!ALLOWED.includes(q.get('mode'))) return; return fetch(q.get('u'));",
        ),
        errors,
      },
      {
        name: 'a check that the search param is present',
        code: get(
          "const q = new URL(incoming.url).searchParams; if (!q.has('u')) return; return fetch(q.get('u'));",
        ),
        errors,
      },
      {
        name: 'a check on a different field of the JSON body',
        code: get(
          'const body = await incoming.json(); if (!ALLOWED.has(body.mode)) return; return fetch(body.url);',
        ),
        errors,
      },
    ],
  });
});
