/**
 * Lock for /llms.txt.
 *
 * An earlier file was a 100 KB list of every docs page body. The index is now a
 * one-screen head plus one line per plugin and per rule, each linking the
 * page's markdown copy. This holds the head to one screen and each rule line to
 * one short line, proves every link goes somewhere real, checks no rule in the
 * manifest is missing, and ties the plugin list to the security-linting skill's
 * stack map so the two cannot disagree about which plugins exist.
 *
 * Revert the route to page bodies and the size checks go red; drop a rule and
 * the coverage check does.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildLlmsIndex, PLUGINS, RULES_HEADING, SITE } from '@/lib/llms-index';
import manifest from '@/data/rules-manifest.json';

const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPO = join(DOCS, '..', '..');
const body = buildLlmsIndex();
const head = body.slice(0, body.indexOf(RULES_HEADING));

describe('llms.txt is one screen, then one line per rule', () => {
  it('keeps the head inside the one-screen budget', () => {
    expect(body).toContain(RULES_HEADING);
    expect(Buffer.byteLength(head)).toBeLessThanOrEqual(7_000);
    expect(head.split('\n').length).toBeLessThanOrEqual(60);
  });

  it('keeps every line short and the whole file an index, not page bodies', () => {
    for (const line of body.split('\n'))
      expect(line.length, line).toBeLessThanOrEqual(400);
    // ~150 bytes a rule; page bodies would be 50x this.
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(
      manifest.rules.length * 250 + 10_000,
    );
  });

  it('lists every rule in the manifest, linking its markdown page', () => {
    for (const r of manifest.rules) {
      if (!r.docsUrl) continue;
      expect(body, r.id).toContain(`- [${r.id}](${r.docsUrl}.md)`);
    }
  });

  it('starts with a title and a one-line summary', () => {
    const [h1, blank, summary] = body.split('\n');
    expect(h1).toMatch(/^# \S/);
    expect(blank).toBe('');
    expect(summary).toMatch(/^> /);
  });

  it('links only to docs pages that exist', () => {
    const links = [
      ...body.matchAll(
        /\]\((https:\/\/eslint\.interlace\.tools\/docs\/[^)]+)\)/g,
      ),
    ].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(manifest.rules.length);
    for (const url of links) {
      const slug = url.slice(`${SITE}/docs/`.length).replace(/\.md$/, '');
      const base = join(DOCS, 'content/docs', slug);
      expect(
        existsSync(`${base}.mdx`) || existsSync(join(base, 'index.mdx')),
        url,
      ).toBe(true);
    }
  });

  it('lists every plugin in the skill stack map, and no plugin that does not exist', () => {
    const map = JSON.parse(
      readFileSync(
        join(REPO, 'skills/security-linting/references/stack-map.json'),
        'utf8',
      ),
    );
    const mapped = map.plugins
      .map((p: { package: string }) => p.package.replace('eslint-plugin-', ''))
      .sort();
    expect(PLUGINS.map(([n]) => n).sort()).toEqual(mapped);
    for (const [n] of PLUGINS)
      expect(
        existsSync(
          join(REPO, 'packages', `eslint-plugin-${n}`, 'package.json'),
        ),
        n,
      ).toBe(true);
  });

  it('says how to use the skill and states its limits', () => {
    expect(body).toContain('claude plugin install interlace@interlace');
    expect(body).toContain('npx skills add ofri-peretz/eslint');
    expect(body).toMatch(/## Limits/);
  });
});

describe('llms routes', () => {
  const read = (p: string) => readFileSync(join(DOCS, 'src', p), 'utf8');

  it('llms.txt serves the short index and llms-full.txt keeps the full page list', () => {
    expect(read('app/llms.txt/route.ts')).toContain('buildLlmsIndex');
    expect(read('app/llms.txt/route.ts')).not.toContain('source.getPages');
    const full = read('app/llms-full.txt/route.ts');
    expect(full).toContain('source.getPages()');
    expect(full).toContain('Documentation index');
  });
});
