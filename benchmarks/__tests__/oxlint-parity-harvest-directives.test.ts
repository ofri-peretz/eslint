/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Issue #1886: harvesting `no-blanket-eslint-disable`'s own test cases into
 * the shared ILB-Oxlint-Parity corpus turned a passing comparison into an
 * "unexplained divergence". RuleTester runs only the rule under test, so a
 * `/* eslint-disable *\/` in a `code:` block is inert there — it is the
 * literal input that rule asserts on. Dropped standalone into the full
 * multi-rule benchmark config, ESLint's own comment processing honours the
 * directive and silently drops every other active rule's finding on that
 * file (here, `import-next/unambiguous` and `import-next/no-unused-modules`),
 * while oxlint's shim does not replicate ESLint's directive handling. Both
 * engines are behaving correctly; the harvester was asking them to agree on
 * a mechanism only one of them runs.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { harvestFile } from '../suites/ilb-oxlint-parity/harvest-fixtures.ts';

function harvest(src: string): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'oxlint-parity-harvest-'));
  const testFile = join(dir, 'rule.test.ts');
  writeFileSync(testFile, src);
  try {
    return harvestFile(testFile, 'conventions', 'no-blanket-eslint-disable');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('harvestFile — ESLint directive comments', () => {
  it('drops a fixture whose code contains a blanket eslint-disable', () => {
    const blocks = harvest(`
      ruleTester.run('no-blanket-eslint-disable', rule, {
        valid: [],
        invalid: [{ code: '/* eslint-disable */\\nx();', errors: [{}] }],
      });
    `);
    expect(blocks).toHaveLength(0);
  });

  it('drops a fixture using eslint-disable-line', () => {
    const blocks = harvest(`
      ruleTester.run('no-blanket-eslint-disable', rule, {
        valid: [],
        invalid: [{ code: 'x(); // eslint-disable-line', errors: [{}] }],
      });
    `);
    expect(blocks).toHaveLength(0);
  });

  it('keeps an unrelated fixture with no directive comment', () => {
    const blocks = harvest(`
      ruleTester.run('some-rule', rule, {
        valid: [],
        invalid: [{ code: 'doSomethingUnsafe();', errors: [{}] }],
      });
    `);
    expect(blocks).toEqual(['doSomethingUnsafe();']);
  });
});
