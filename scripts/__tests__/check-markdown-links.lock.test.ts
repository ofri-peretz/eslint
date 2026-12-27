/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * oxfmt indents the wrapped lines of a list item by four spaces. The link
 * checker took such a line for an indented code block and missed the backtick
 * that closed a code span, so the code after it was scanned as links.
 *
 * @provenBy {"file":"scripts/check-markdown-links.ts","find":"if (!inInlineCode && /^(    |\\t)/","replace":"if (/^(    |\\t)/"}
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';

const TSX_LOADER = pathToFileURL(
  createRequire(import.meta.url).resolve('tsx'),
).href;
const SCRIPT = resolve(__dirname, '../check-markdown-links.ts');

function brokenLinks(markdown: string): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'md-links-'));
  try {
    writeFileSync(join(dir, 'a.md'), markdown);
    const run = spawnSync(process.execPath, ['--import', TSX_LOADER, SCRIPT], {
      cwd: dir,
      encoding: 'utf-8',
    });
    return [...run.stdout.matchAll(/❌ Line \d+: (.*)/g)].map((m) => m[1]!);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

it('reads a code span that closes on a line indented by four spaces', () => {
  const markdown = [
    "- first `app['set']('trust proxy',",
    "    true)` then `router['post']('/x', h)` and",
    '  [a real link](./missing.md)',
    '',
  ].join('\n');
  expect(brokenLinks(markdown)).toEqual(['./missing.md']);
});
