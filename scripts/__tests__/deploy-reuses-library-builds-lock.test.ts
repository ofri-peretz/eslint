/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @provenBy {"file":"vercel.json","find":" --cache=local:rw","replace":""}
 * @provenBy {"file":"turbo.json","find":"    \"packages/ui/scripts/**\",\n","replace":""}
 *
 * `vercel pull` writes TURBO_REMOTE_ONLY=true and TURBO_CACHE=remote:rw into the build environment.
 * With no remote cache in the job, Turbo then has no cache at all and rebuilt all 22 tasks on every
 * docs deploy (5m22s on 2026-12-23). The explicit flag wins over both variables.
 *
 * The docs build must never read a cache: it fetches live stats and inlines the PostHog key, and
 * Turbo hashes neither, so a hit could ship an old or keyless site. It still runs through Turbo so
 * Turbo keeps filtering which environment variables the build can see.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../..');
const read = (file: string): string =>
  readFileSync(resolve(ROOT, file), 'utf8');

describe('the docs deploy reuses library builds and nothing else', () => {
  const [libraries, docs, ...rest] = (
    JSON.parse(read('vercel.json')).buildCommand as string
  ).split(' && ');

  it('builds only the libraries through Turbo, with the local cache forced on', () => {
    expect(libraries).toBe(
      "npx turbo run build --filter='docs^...' --cache=local:rw",
    );
  });

  it('always runs the docs build itself, with every cache off', () => {
    expect(docs).toBe(
      'npx turbo run build --filter=docs --only --cache=local:,remote:',
    );
    expect(rest).toEqual([]);
  });

  // `@interlace/ui` runs scripts/preserve-use-client.mjs in its build.
  it('rebuilds the libraries when a script their build runs changes', () => {
    expect(JSON.parse(read('turbo.json')).globalDependencies).toEqual(
      expect.arrayContaining([
        'packages/ui/scripts/**',
        'scripts/build-package.ts',
        'scripts/lib/**',
      ]),
    );
  });

  it('restores the Turbo cache but never the Next.js one', () => {
    const workflow = read('.github/workflows/deploy-docs.yml');
    expect(workflow).toContain('uses: ./.github/actions/setup');
    expect(workflow).not.toMatch(/^\s*turbo-cache: 'false'/m);
    expect(workflow).not.toMatch(/^\s*next-cache: 'true'/m);
  });
});
