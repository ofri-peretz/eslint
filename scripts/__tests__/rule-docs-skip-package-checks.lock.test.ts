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
 * A pull request runs only the models of the rules it changed. That is safe
 * because every model runs at night and a failure opens an issue.
 *
 * @provenBy {"file":".github/workflows/fidelity.yml","find":"      - '!packages/eslint-plugin-*\/docs/**'\n","replace":""}
 * @provenBy {"file":".github/workflows/oxlint-parity.yml","find":"      - '!packages/eslint-plugin-*\/docs/**'\n","replace":""}
 * @provenBy {"file":"benchmarks/suites/fidelity/pick.cjs","find":" || plugin[2].startsWith('docs/')","replace":""}
 */
import { describe, it, expect } from 'vitest';
import { globSync, readFileSync } from 'node:fs';
import { matchesGlob, join, resolve } from 'node:path';
import { parse } from 'yaml';
import { pick } from '../../benchmarks/suites/fidelity/pick.cjs';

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

describe('the models a pull request runs', () => {
  const has = (id: string) =>
    ['jwt/no_decode', 'import-next/order', 'import-next/export_rule'].includes(
      id,
    );
  const rule = 'packages/eslint-plugin-jwt/src/rules/no-decode';

  it('are those of the rules it changed, as a file, a folder or a test', () => {
    for (const f of [`${rule}.ts`, `${rule}/index.ts`, `${rule}.test.ts`]) {
      expect(pick([f], has), f).toEqual(['jwt/', 'jwt/no_decode']);
    }
    expect(
      pick(['packages/eslint-plugin-import-next/src/rules/export.ts'], has),
    ).toEqual(['import-next/', 'import-next/export_rule']);
  });

  it('include a changed model, and check a deleted one is not missed', () => {
    const dir = 'benchmarks/suites/fidelity/models/jwt';
    expect(pick([`${dir}/no_decode.qnt`], has)).toEqual([
      'jwt/',
      'jwt/no_decode',
    ]);
    expect(pick([`${dir}/gone.cjs`], has)).toEqual(['jwt/']);
  });

  it('are none for a rule doc, and one small plugin for the harness', () => {
    expect(
      pick(['packages/eslint-plugin-jwt/docs/rules/no-decode.md'], has),
    ).toEqual([]);
    expect(pick(['benchmarks/suites/fidelity/run.cjs'], has)).toEqual([
      'sqlite-security',
    ]);
  });
});

it('every model is reachable from the rule it is named after', () => {
  const models = join(ROOT, 'benchmarks/suites/fidelity/models');
  const lost = globSync('*/*.cjs', { cwd: models }).filter((f) => {
    const id = f.slice(0, -4);
    const [plugin, model] = id.split('/');
    const name = readFileSync(join(models, f), 'utf-8').match(
      /\brule:\s*['"]([^'"]+)['"]/,
    )?.[1];
    return !pick(
      [`packages/eslint-plugin-${plugin}/src/rules/${name}.ts`],
      (m) => m === `${plugin}/${model}`,
    ).includes(id);
  });
  expect(lost).toEqual([]);
});

it.each(['fidelity.yml', 'oxlint-parity.yml', 'security-linting-skill.yml'])(
  '%s runs every night and opens an issue when that run fails or times out',
  (name) => {
    const { on, jobs } = parse(text(name));
    expect(on.schedule[0].cron).toMatch(/^\d+ \d+ \* \* \*$/);
    expect(jobs.report.permissions.issues).toBe('write');
    // A timed-out job ends as `cancelled`, so `failure()` alone misses it.
    expect(jobs.report.if).toMatch(/^always\(\).*('cancelled'|!= 'success')/);
  },
);
