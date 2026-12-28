/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The three reads of a WHATWG `Request` a route handler makes. Which parameter
 * is a request is decided in `utils/web-request.ts` and tested in depth beside
 * `no-ssrf`; this file pins that the fs rule asks it, on every walk it makes.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe as suite, it, afterAll } from 'vitest';
import * as parser from '@typescript-eslint/parser';

import { detectNonLiteralFsFilename } from './index';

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

const errors = [{ messageId: 'fsPathTraversal' as const }];
const get = (body: string) =>
  `import fs from 'node:fs'; import path from 'node:path'; export async function GET(incoming) { ${body} }`;

suite('detect-non-literal-fs-filename — the values of a web Request', () => {
  ruleTester.run('web-request', detectNonLiteralFsFilename, {
    valid: [
      {
        name: 'the search params of a URL built from configuration',
        code: get(
          "const base = 'https://a.example'; const url = new URL(base); return fs.readFileSync(url.searchParams.get('f'));",
        ),
      },
      {
        name: 'a search param reduced to its basename',
        code: get(
          "return fs.readFileSync(path.join('/data', path.basename(incoming.nextUrl.searchParams.get('f'))));",
        ),
      },
      {
        name: 'a search param checked against a fixed list',
        code: get(
          "const f = new URL(incoming.url).searchParams.get('f'); if (!['a.txt'].includes(f)) return; return fs.readFileSync('/data/' + f);",
        ),
      },
      {
        name: 'a search param, when taintSources leaves requests to another rule',
        code: get(
          "return fs.readFileSync(incoming.nextUrl.searchParams.get('f'));",
        ),
        options: [{ taintSources: ['process'] }],
      },
      {
        name: 'the JSON of a response, which is also a parameter',
        code: "import fs from 'node:fs'; async function save(response) { const page = await response.json(); return fs.readFileSync(page.file); }",
      },
    ],
    invalid: [
      {
        name: 'a search param of new URL(request.url)',
        code: get(
          "return fs.readFileSync(new URL(incoming.url).searchParams.get('f'));",
        ),
        errors,
      },
      {
        name: 'a search param of nextUrl joined onto a base',
        code: get(
          "const f = incoming.nextUrl.searchParams.get('f'); return fs.readFileSync(path.join('/data', f));",
        ),
        errors,
      },
      {
        name: 'a field of the JSON body',
        code: get(
          'const body = await incoming.json(); return fs.readFileSync(body.file);',
        ),
        errors,
      },
      {
        name: 'a search param joined onto a directory from the environment',
        code: get(
          "return fs.readFileSync(path.join(process.env.DATA, incoming.nextUrl.searchParams.get('f')));",
        ),
        errors,
      },
      {
        name: 'an unchecked search param beside a checked one',
        code: get(
          "const q = incoming.nextUrl.searchParams; const d = q.get('d'); if (!['a'].includes(d)) return; return fs.readFileSync(d + '/' + q.get('f'));",
        ),
        errors,
      },
    ],
  });
});
