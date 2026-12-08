/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A `TemplateLiteral` from another parser need not carry `quasis`.
 *
 * Adoption run 2026-12-08 against ghostfolio/ghostfolio: with
 * `@angular-eslint/template-parser` on `.html` files, the recommended preset
 * crashed the whole lint run — "Cannot read properties of undefined (reading
 * 'map')" in `literalTextOf`. Angular's template AST names a template literal
 * `TemplateLiteral` but holds its text in `elements`, not `quasis`.
 */
import { describe, expect, it } from 'vitest';
import { noXpathInjection } from './index';

describe('no-xpath-injection on a foreign TemplateLiteral node', () => {
  it('skips a template node without quasis instead of throwing', () => {
    const reports: unknown[] = [];
    const listeners = noXpathInjection.create({
      id: 'no-xpath-injection',
      options: [],
      settings: {},
      report: (d: unknown) => reports.push(d),
      sourceCode: { getText: () => '' },
    } as never) as Record<string, (node: unknown) => void>;

    expect(() =>
      listeners.TemplateLiteral!({
        type: 'TemplateLiteral',
        elements: [],
        expressions: [],
        parent: { type: 'Program' },
      }),
    ).not.toThrow();
    expect(reports).toEqual([]);
  });
});
