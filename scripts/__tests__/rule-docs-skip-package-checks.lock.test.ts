/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/**
 * Lock: a pull request that only edits rule docs does not start the model
 * fidelity or oxlint parity jobs.
 *
 * #2301 changed two docs files and ran both: 511 s of fidelity and 145 s of
 * parity, on code it had not touched. GitHub applies `paths` in order, so the
 * exclusion only works after the patterns it narrows.
 *
 * @provenBy {"file":".github/workflows/fidelity.yml","find":"      - '!packages/eslint-plugin-*\/docs/**'\n","replace":""}
 * @provenBy {"file":".github/workflows/oxlint-parity.yml","find":"      - '!packages/eslint-plugin-*\/docs/**'\n","replace":""}
 * @provenBy {"file":".github/workflows/fidelity.yml","find":" -- ':!packages/eslint-plugin-*\/docs/*'","replace":""}
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { matchesGlob, join, resolve } from 'node:path';
import { parse } from 'yaml';

const ROOT = resolve(__dirname, '..', '..');
const text = (name: string) =>
  readFileSync(join(ROOT, '.github/workflows', name), 'utf-8');

/** GitHub's `paths` rule for one file: the last pattern that matches decides. */
const starts = (name: string, file: string): boolean => {
  const paths = parse(text(name)).on.pull_request.paths as string[];
  const last = paths.findLast((p) => matchesGlob(file, p.replace(/^!/, '')));
  return last !== undefined && !last.startsWith('!');
};

describe.each(['fidelity.yml', 'oxlint-parity.yml'])('%s', (name) => {
  it('does not start for a rule doc', () => {
    expect(
      starts(name, 'packages/eslint-plugin-jwt/docs/rules/no-decode.md'),
    ).toBe(false);
  });

  it('still starts for the rule, its manifest and its README', () => {
    for (const f of ['src/index.ts', 'package.json', 'README.md']) {
      expect(starts(name, `packages/eslint-plugin-jwt/${f}`)).toBe(true);
    }
  });
});

it('a rule doc beside a code change does not pick its plugin for fidelity', () => {
  expect(text('fidelity.yml')).toContain(
    "...HEAD -- ':!packages/eslint-plugin-*/docs/*')",
  );
});
