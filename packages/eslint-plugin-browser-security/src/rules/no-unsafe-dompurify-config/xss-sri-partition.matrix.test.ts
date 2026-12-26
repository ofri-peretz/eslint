/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Partition of require-subresource-integrity, no-unsafe-dompurify-config and
 * no-angular-bypass-sanitization against the sibling rules that share their CWE.
 *
 * A RuleTester runs one rule, so no rule's own suite can see a double report.
 * This lints each shape with EVERY rule of the plugin that shares the CWE and
 * asserts exactly one report, from the owner.
 */
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { describe, it, expect } from 'vitest';
import { rules } from '../../index';

const SHAPES: ReadonlyArray<[owner: string, code: string]> = [
  [
    'require-subresource-integrity',
    'const a = <script src="https://cdn.example.com/a.js" />;',
  ],
  [
    'require-subresource-integrity',
    'const s = document.createElement("script"); s.src = "https://cdn.example.com/a.js"; document.head.appendChild(s);',
  ],
  [
    'no-unsafe-dompurify-config',
    'import P from "dompurify"; P.sanitize(h, { ADD_TAGS: ["script"] });',
  ],
  [
    'no-unsafe-dompurify-config',
    'import P from "dompurify"; P.sanitize(h, { SANITIZE_DOM: false });',
  ],
  [
    'no-angular-bypass-sanitization',
    'import { DomSanitizer } from "@angular/platform-browser"; class C { constructor(private s: DomSanitizer) {} f(v: string) { return this.s.bypassSecurityTrustHtml(v); } }',
  ],
];

const cweOf = (rule: string): string | undefined =>
  (rules[rule]?.meta.docs as { cwe?: string } | undefined)?.cwe;

describe('browser-security SRI, DOMPurify and Angular partition', () => {
  it.each(SHAPES)('%s owns %s alone within its CWE', (owner, code) => {
    const cwe = cweOf(owner);
    const family = Object.keys(rules).filter((r) => cweOf(r) === cwe);
    const linter = new Linter();
    const messages = linter.verify(
      code,
      [
        {
          files: ['**/*.tsx'],
          plugins: { bs: { rules } },
          languageOptions: {
            parser,
            parserOptions: { ecmaFeatures: { jsx: true } },
          },
          rules: Object.fromEntries(family.map((r) => [`bs/${r}`, 'error'])),
        },
      ],
      { filename: 'a.tsx' },
    );
    expect(messages.map((m) => m.ruleId)).toEqual([`bs/${owner}`]);
  });
});
