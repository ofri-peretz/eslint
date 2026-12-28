/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * HTML composed with a template literal is the same flaw as HTML composed with
 * `+`. `res.send('<h1>' + req.query.n + '</h1>')` reported and
 * `` res.send(`<h1>${req.query.n}</h1>`) `` did not, because the response path
 * started from a `Literal` and a template has none.
 *
 * The receiver has to come from a function parameter, which is how every
 * handler gets its response: a file stream or a socket the module opened itself
 * is not a page a browser renders.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noImproperSanitization } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const unsafe = [{ messageId: 'unsafeReplaceSanitization' as const }];
const handler = (body: string) => `app.get('/', (req, res) => { ${body} });`;

describe('no-improper-sanitization — HTML in a template literal', () => {
  ruleTester.run('template-html', noImproperSanitization, {
    valid: [
      {
        name: 'the value is escaped',
        code: handler('res.send(`<h1>${escapeHtml(req.query.n)}</h1>`);'),
      },
      {
        name: 'the value is escaped by a helper written in the same file',
        code: `const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
${handler('res.send(`<h1>${esc(req.query.n)}</h1>`);')}`,
      },
      {
        name: 'an escaped value with a constant fallback',
        code: handler(
          "res.send(`<h1>${escapeHtml(req.query.n) || 'guest'}</h1>`);",
        ),
      },
      {
        name: 'a response name declared twice is not resolved',
        code: 'function show(req, res) { var res = open(); res.send(`<h1>${req.query.n}</h1>`); }',
      },
      {
        name: 'the value is escaped through a table of entities',
        code: `const esc = (v) => v.replace(/[&<>"']/g, (c) => ENTITIES[c]);
${handler('res.send(`<h1>${esc(req.query.n)}</h1>`);')}`,
      },
      {
        name: 'the value is escaped by a function declaration in the same file',
        code: `${handler('res.send(`<h1>${esc(req.query.n)}</h1>`);')}
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }`,
      },
      {
        name: 'every value is constant',
        code: `const TITLE = 'Home'; ${handler('res.send(`<h1>${TITLE}</h1><p>${1 + 1}</p>`);')}`,
      },
      {
        name: 'no value at all',
        code: handler('res.send(`<h1>Hello</h1>`);'),
      },
      {
        name: 'a choice between two constants',
        code: handler("res.send(`<p>${req.user ? 'in' : 'out'}</p>`);"),
      },
      {
        name: 'a number cannot carry markup',
        code: handler(
          'res.send(`<p>${Number(req.query.n)} of ${items.length}</p>`);',
        ),
      },
      {
        name: 'a list whose items are escaped',
        code: handler(
          "res.send(`<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`);",
        ),
      },
      {
        name: 'the text holds no HTML',
        code: handler('res.send(`Hello ${req.query.n}, 1 < 2`);'),
      },
      {
        name: 'a tagged template escapes for itself',
        code: handler('res.send(html`<h1>${req.query.n}</h1>`);'),
      },
      {
        name: 'a tagged template inside the text',
        code: handler('res.send(`<h1>${html`<b>${req.query.n}</b>`}</h1>`);'),
      },
      {
        name: 'a stream the module opened itself is not a response',
        code: 'const out = createWriteStream(file); out.write(`<h1>${title}</h1>`);',
      },
      {
        name: 'the terminal is not a response',
        code: 'function usage(name) { process.stdout.write(`<b>${name}</b>`); }',
      },
      {
        name: 'the template is an argument of another call',
        code: handler('res.send(render(`<h1>${req.query.n}</h1>`));'),
      },
      {
        name: 'the template only decides a choice',
        code: handler(
          "res.send(cache.has(`<b>${req.query.n}`) ? 'yes' : 'no');",
        ),
      },
    ],
    invalid: [
      {
        name: 'res.send with a request value',
        code: handler('res.send(`<h1>${req.query.n}</h1>`);'),
        errors: unsafe,
      },
      {
        name: 'res.end in node:http with a variable',
        code: "http.createServer((req, res) => { const q = new URL(req.url, 'http://x').searchParams.get('q'); res.end(`<h1>${q}</h1>`); });",
        errors: unsafe,
      },
      {
        name: 'res.write',
        code: handler('res.write(`<li>${req.body.name}</li>`);'),
        errors: unsafe,
      },
      {
        name: 'after a chained status call',
        code: handler('res.status(404).send(`<p>No ${req.path}</p>`);'),
        errors: unsafe,
      },
      {
        name: 'a value inside an attribute',
        code: handler('res.send(`<a href="${req.query.u}">x</a>`);'),
        errors: unsafe,
      },
      {
        name: 'one escaped value does not cover the other',
        code: handler(
          'res.send(`<p>${escapeHtml(req.query.a)} ${req.query.b}</p>`);',
        ),
        errors: unsafe,
      },
      {
        name: 'a list whose items are not escaped',
        code: handler(
          "res.send(`<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`);",
        ),
        errors: unsafe,
      },
      {
        name: 'String.raw does not escape',
        code: handler('res.send(`<p>${String.raw`${req.query.n}`}</p>`);'),
        errors: unsafe,
      },
      {
        name: 'one finding per call: a literal inside the template',
        code: handler("res.send(`<p>${req.query.n || '<i>none</i>'}</p>`);"),
        errors: unsafe,
      },
      {
        name: 'one finding per call: a literal before the template',
        code: handler("res.send('<html>' + `<p>${req.query.n}</p>`);"),
        errors: unsafe,
      },
      {
        name: 'one finding per call: two templates',
        code: handler(
          'res.send(`<p>${req.query.a}</p>` + `<p>${req.query.b}</p>`);',
        ),
        errors: unsafe,
      },
      {
        name: 'one side of a choice',
        code: handler(
          "res.send(req.query.n ? `<h1>${req.query.n}</h1>` : 'none');",
        ),
        errors: unsafe,
      },
      {
        name: 'replacing only the first character is no escaper',
        code: `const esc = (v) => v.replace(/[<>]/, (c) => ENTITIES[c]); ${handler('res.send(`<h1>${esc(req.query.n)}</h1>`);')}`,
        errors: unsafe,
      },
      {
        name: 'replacing everything but the brackets is no escaper',
        code: `const esc = (v) => v.replace(/[^<>]/g, ''); ${handler('res.send(`<h1>${esc(req.query.n)}</h1>`);')}`,
        errors: unsafe,
      },
      {
        name: 'a local function that does not escape is no escaper',
        code: `const show = (s) => s.trim(); ${handler('res.send(`<h1>${show(req.query.n)}</h1>`);')}`,
        errors: unsafe,
      },
    ],
  });
});
