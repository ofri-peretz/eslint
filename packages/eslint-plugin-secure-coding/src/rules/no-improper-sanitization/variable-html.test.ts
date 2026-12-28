/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A page is usually put together in a variable first and sent afterwards.
 * `res.send('<p>' + req.query.q + '</p>')` reported, while the same text in
 * `const h` followed by `res.send(h)` did not, and neither did
 * `res.end('<p>' + req.query.q + '</p>')`.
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
const handler = (body: string) =>
  `app.get('/', async (req, res) => { ${body} });`;

describe('no-improper-sanitization — HTML in a variable or in res.end', () => {
  ruleTester.run('variable-html', noImproperSanitization, {
    valid: [
      {
        name: 'constant HTML in a variable',
        code: handler("const h = '<p>hello</p>'; res.send(h);"),
      },
      {
        name: 'constant HTML in res.end',
        code: handler("res.end('<p>' + 'hello' + '</p>');"),
      },
      {
        name: 'the value is escaped while it is joined',
        code: handler(
          "const h = '<p>' + escapeHtml(req.query.q) + '</p>'; res.send(h);",
        ),
      },
      {
        name: 'the value is escaped before it is joined',
        code: handler(
          "let q = escapeHtml(req.query.q); let h = '<p>'; h += q; res.end(h);",
        ),
      },
      {
        name: 'the value is replaced by an escaped one',
        code: handler(
          "let q = req.query.q; q = escapeHtml(q); const h = '<p>' + q; res.send(h);",
        ),
      },
      {
        name: 'the finished page is sanitized',
        code: handler(
          "let h = '<p>' + req.query.q; h = DOMPurify.sanitize(h); res.send(h);",
        ),
      },
      {
        name: 'the variable is never sent',
        code: handler("const h = '<p>' + req.query.q; res.send('ok');"),
      },
      {
        name: 'the variable is sent to something that is not a response',
        code: "const out = open(); function f(req) { const h = '<p>' + req.query.q; out.end(h); }",
      },
      {
        name: 'the value is added after the page was sent',
        code: handler("let h = '<p>'; res.write(h); h += req.query.q;"),
      },
      {
        name: 'the unsafe text was replaced before sending',
        code: handler(
          "let h = '<p>' + req.query.q; h = '<p>none</p>'; res.send(h);",
        ),
      },
      {
        name: 'a parameter whose origin cannot be seen',
        code: 'function show(res, html) { res.send(html); }',
      },
      {
        name: 'a parameter whose origin cannot be seen, joined in a variable',
        code: "function show(res, title) { const h = '<p>' + title + '</p>'; res.send(h); }",
      },
      {
        name: 'the variable holds no HTML',
        code: handler("const h = 'Hello ' + req.query.q; res.send(h);"),
      },
      {
        name: 'a page built once when the module loads',
        code: `const PAGE = '<p>' + VERSION.name; ${handler('res.send(PAGE);')}`,
      },
      {
        name: 'constant pieces joined to the variable itself',
        code: handler(
          "let h = '<ul>'; h = h + '<li>one</li>'; h = h.trim(); res.send(h);",
        ),
      },
      {
        name: 'a counter',
        code: handler(
          "let n = 0; n++; const h = '<p>' + n + '</p>'; res.send(h);",
        ),
      },
      {
        name: 'no argument',
        code: handler('res.end();'),
      },
      {
        name: 'marked as safe by the author',
        code: handler(
          "/** @safe */\nconst h = '<p>' + req.query.q; res.send(h);",
        ),
      },
      {
        name: 'a value assigned in a loop is escaped there',
        code: handler(
          "let h = '<ul>'; for (const r of await rows()) { h += '<li>' + escapeHtml(r.name); } res.send(h);",
        ),
      },
    ],
    invalid: [
      {
        name: 'the value is escaped only after it was joined',
        code: handler(
          "let q = req.query.q; const h = '<p>' + q; q = escapeHtml(q); res.send(h);",
        ),
        errors: unsafe,
      },
      {
        name: 'a joined string in res.end',
        code: handler("res.end('<p>' + req.query.q + '</p>');"),
        errors: unsafe,
      },
      {
        name: 'a joined string in a const, res.send',
        code: handler("const h = '<p>' + req.query.q + '</p>'; res.send(h);"),
        errors: unsafe,
      },
      {
        name: 'a joined string in a const, res.end',
        code: handler("const h = '<p>' + req.query.q + '</p>'; res.end(h);"),
        errors: unsafe,
      },
      {
        name: 'a template literal in a const',
        code: handler('const h = `<p>${req.query.q}</p>`; res.send(h);'),
        errors: unsafe,
      },
      {
        name: 'a let built up with +=',
        code: handler(
          "let h = '<p>'; h += req.query.q; h += '</p>'; res.send(h);",
        ),
        errors: unsafe,
      },
      {
        name: 'a let joined to itself',
        code: handler("let h = '<p>'; h = h + req.query.q; res.send(h);"),
        errors: unsafe,
      },
      {
        name: 'a let assigned in one branch',
        code: handler(
          "let h = '<p>none</p>'; if (req.query.q) { h = '<p>' + req.query.q; } res.send(h);",
        ),
        errors: unsafe,
      },
      {
        name: 'the unsafe text is replaced in one branch only',
        code: handler(
          "let h = '<p>' + req.query.q; if (done) { h = '<p>none</p>'; } res.send(h);",
        ),
        errors: unsafe,
      },
      {
        name: 'rows added in a callback',
        code: handler(
          "let h = '<ul>'; rows.forEach((r) => { h += '<li>' + r.name; }); res.send(h);",
        ),
        errors: unsafe,
      },
      {
        name: 'a callback parameter added as it is',
        code: handler(
          "let h = '<ul>'; req.body.names.forEach((n) => { h += '<li>' + n; }); res.send(h);",
        ),
        errors: unsafe,
      },
      {
        name: 'the value is in a variable of its own',
        code: handler(
          "const { q } = req.query; const h = '<p>' + q; res.status(200).send(h);",
        ),
        errors: unsafe,
      },
      {
        // The two literals are reported as before; the variable adds nothing.
        name: 'no extra finding when the literals in the call are reported',
        code: handler(
          "const h = '<p>' + req.query.q; res.send('<html>' + h + '</html>');",
        ),
        errors: [...unsafe, ...unsafe],
      },
      {
        name: 'one finding per call: the variable twice',
        code: handler("const h = '<p>' + req.query.q; res.send(h + h);"),
        errors: unsafe,
      },
      {
        name: 'one side of a choice',
        code: handler(
          "const h = req.query.q ? '<p>' + req.query.q : 'none'; res.send(h || 'x');",
        ),
        errors: unsafe,
      },
      {
        name: 'a value typed in TypeScript',
        code: handler(
          "const h = ('<p>' + req.query.q) as string; res.send(h!);",
        ),
        errors: unsafe,
      },
    ],
  });
});
