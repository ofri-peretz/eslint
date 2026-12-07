/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A same-file escaper that rewrites `<` and `>` through a lookup (so it is not a
 * `.replace` chain with literal entities) but whose pattern never matches the
 * quote that delimits the attribute it is called in. The value can close the
 * attribute and add its own. Judged by the pattern, never by a name.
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

const lookup = (cls: string) =>
  `const MAP = { '&': '&amp;', '>': '&gt;', '<': '&lt;', '"': '&quot;' };
function esc(s) { return s.replace(/[${cls}]/g, (m) => MAP[m]); }`;
const attr =
  'const tag = (loc) => `<meta http-equiv="refresh" content="0; url=${esc(loc)}">`;';
const text = 'const tag = (loc) => `<p>${esc(loc)}</p>`;';
const single = "const tag = (loc) => `<meta content='${esc(loc)}'>`;";

describe('no-improper-sanitization — attribute-position escaper', () => {
  ruleTester.run('attribute-position-escaper', noImproperSanitization, {
    valid: [
      {
        name: 'body escaper used in element content',
        code: `${lookup('&<>')}\n${text}`,
      },
      {
        name: 'pattern also matches the double quote',
        code: `${lookup('&<>"')}\n${attr}`,
      },
      {
        name: 'imported escaper is not judged',
        code: `import { esc } from './x';\n${attr}`,
      },
      {
        name: 'not an escaper: no angle bracket',
        code: `${lookup('&')}\n${attr}`,
      },
      {
        name: 'a callee that is not a function',
        code: `const esc = 1;\n${attr}`,
      },
      {
        name: 'a callee that resolves nowhere',
        code: attr,
      },
      {
        name: 'a body with more than one statement',
        code: `function esc(s) { log(s); return s.replace(/[&<>]/g, (m) => MAP[m]); }\n${attr}`,
      },
      {
        name: 'a body that returns nothing',
        code: `function esc(s) { return; }\n${attr}`,
      },
      {
        name: 'a body that returns something other than a replace',
        code: `const esc = (s) => s.trim();\n${attr}`,
      },
      {
        name: 'a pattern held in a variable is not read',
        code: `const RE = /[&<>]/g;\nconst esc = (s) => s.replace(RE, (m) => MAP[m]);\n${attr}`,
      },
      {
        name: 'a literal replacement is the chain case, not this one',
        code: `const esc = (s) => s.replace(/[&<>]/g, '');\n${attr}`,
      },
      {
        name: 'an escape-sequence pattern may name the quote',
        code: `const esc = (s) => s.replace(/[&<>\\x22]/g, (m) => MAP[m]);\n${attr}`,
      },
      {
        name: 'a replace call with no replacement argument',
        code: `const esc = (s) => s.replace(/[&<>]/g);\n${attr}`,
      },
    ],
    invalid: [
      {
        name: 'arrow expression body',
        code: `const esc = (s) => s.replace(/[&<>]/g, (m) => MAP[m]);\n${attr}`,
        errors: [{ messageId: 'incompleteHtmlEscaping' }],
      },
      {
        name: 'lookup escaper without a quote in a double-quoted attribute',
        code: `${lookup('&<>')}\n${attr}`,
        errors: [{ messageId: 'incompleteHtmlEscaping' }],
      },
      {
        name: 'single-quoted attribute, pattern lacks the apostrophe',
        code: `${lookup('&<>')}\n${single}`,
        errors: [{ messageId: 'incompleteHtmlEscaping' }],
      },
    ],
  });
});
