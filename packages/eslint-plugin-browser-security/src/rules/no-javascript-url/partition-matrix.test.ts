/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Partition of the five browser rules added from the unicorn gap:
 * no-javascript-url, require-css-escape, no-invalid-sri-integrity,
 * no-ineffective-csp-directive and no-document-cookie.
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
  ['no-javascript-url', 'location.href = "javascript:alert(1)";'],
  ['no-javascript-url', 'a.setAttribute("href", "javascript:void(0)");'],
  ['no-javascript-url', 'const a = <a href="javascript:alert(1)">x</a>;'],
  ['require-css-escape', 'document.querySelector(`#${id}`);'],
  ['require-css-escape', 'el.closest(`[data-id="${id}"]`);'],
  [
    'no-invalid-sri-integrity',
    'const s = <script src="a.js" integrity="md5-abc" />;',
  ],
  [
    'no-ineffective-csp-directive',
    'const m = <meta httpEquiv="Content-Security-Policy" content="frame-ancestors \'none\'" />;',
  ],
  ['no-document-cookie', 'document.cookie = "a=1";'],
];

const cweOf = (rule: string): string | undefined =>
  (rules[rule]?.meta.docs as { cwe?: string } | undefined)?.cwe;

describe('browser-security new-rule partition', () => {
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
