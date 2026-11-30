/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Lock: a NEW util file does not drag its whole plugin into the pre-commit
 * rule gates. Adding `src/utils/ws-server.ts` for two new rules demanded a
 * case description from 41 untouched node-security rules. An EDITED util
 * still widens to the plugin, because existing rules may import it.
 */
import { describe, expect, it } from 'vitest';
import { rulesFromDiff } from '../rule-audit-gate';

const rulesOf = () => ['a', 'b'];

describe('rulesFromDiff', () => {
  it('an added util lists only the rules in the diff', () => {
    const diff = [
      'A\tpackages/eslint-plugin-node-security/src/utils/new.ts',
      'A\tpackages/eslint-plugin-node-security/src/rules/c/index.ts',
    ].join('\n');
    expect(rulesFromDiff(diff, rulesOf)).toEqual(['node-security/c']);
  });

  it('an edited util widens to every rule in its plugin', () => {
    const diff = 'M\tpackages/eslint-plugin-node-security/src/utils/old.ts';
    expect(rulesFromDiff(diff, rulesOf).sort()).toEqual([
      'node-security/a',
      'node-security/b',
    ]);
  });

  it('a renamed util is read by its new path and still widens', () => {
    const diff =
      'R100\tpackages/x/old.ts\tpackages/eslint-plugin-secure-coding/src/utils/moved.ts';
    expect(rulesFromDiff(diff, rulesOf)).toHaveLength(2);
  });
});
