/**
 * Findability: can a beginner find the right page with the site's own search?
 *
 * Each question below is worded the way someone new would type it (no rule
 * names, no jargon). The check builds the same Orama `advanced` index the
 * Cmd+K search uses — title, description, headings and paragraph text of every
 * MDX page — and asks whether an expected page is in the top 3 results.
 *
 * Ratchet: `findability-baseline.json` lists the questions that miss today.
 * A question that starts missing fails; a baselined question that now hits
 * fails too, so the baseline is shrunk in the same change. To fix a miss,
 * improve the page (title, description, a heading in plain words), not the query.
 *
 * ponytail: indexes MDX straight from disk rather than through the compiled
 * `source`, so remark-structure details (tables, components) are approximated.
 * Move to `createFromSource` if a miss here ever disagrees with the live site.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createSearchAPI } from 'fumadocs-core/search/server';
import baseline from './findability-baseline.json';

const QUESTIONS: Array<{ id: string; q: string; expect: RegExp }> = [
  {
    id: 'install',
    q: 'how do I install it',
    expect: /^\/docs\/getting-started(\/installation)?$/,
  },
  {
    id: 'which-plugin',
    q: 'which plugin should I use',
    expect: /which-plugin/,
  },
  { id: 'turn-off-rule', q: 'turn off a rule', expect: /faq|configuration/ },
  {
    id: 'test-files',
    q: 'disable a rule in test files',
    expect: /faq|configuration/,
  },
  { id: 'what-is-cwe', q: 'what is CWE', expect: /glossary|cwe-compatibility/ },
  {
    id: 'flat-config',
    q: 'flat config setup',
    expect: /flat-config|configuration/,
  },
  { id: 'sql', q: 'sql injection', expect: /no-sql-injection|no-unsafe-query/ },
  { id: 'eval', q: 'using eval is dangerous', expect: /no-eval|detect-eval/ },
  {
    id: 'password',
    q: 'password hardcoded in code',
    expect: /hardcoded-credentials/,
  },
  {
    id: 'api-key',
    q: 'api key committed in source code',
    expect: /hardcoded-api-key/,
  },
  { id: 'innerhtml', q: 'innerHTML xss', expect: /innerhtml/ },
  {
    id: 'path',
    q: 'path traversal',
    expect: /path-traversal|arbitrary-file-access|non-literal-fs|zip-slip/,
  },
  {
    id: 'command',
    q: 'command injection with exec',
    expect: /shell-injection|child-process|dynamic-command|command-injection/,
  },
  { id: 'redos', q: 'regex denial of service', expect: /redos|unsafe-regex/ },
  {
    id: 'random',
    q: 'Math.random for tokens',
    expect: /math-random-crypto|weak-random/,
  },
  {
    id: 'jwt-storage',
    q: 'jwt in localStorage',
    expect: /jwt-in-storage|sensitive-localstorage/,
  },
  { id: 'ssrf', q: 'server side request forgery', expect: /no-ssrf/ },
  { id: 'oxlint', q: 'use with oxlint', expect: /oxlint/ },
  { id: 'editor', q: 'vs code editor setup', expect: /editor-integration/ },
  { id: 'ci', q: 'run in github actions', expect: /ci-cd/ },
  {
    id: 'migrate',
    q: 'migrate from eslint-plugin-security',
    expect: /migrate-from-security-node|with-eslint-plugin-security/,
  },
  {
    id: 'cors',
    q: 'cors allows every origin',
    expect: /permissive-cors|cors-check/,
  },
  {
    id: 'timing',
    q: 'timing attack when comparing secrets',
    expect: /timing-unsafe-compare|insecure-comparison/,
  },
  {
    id: 'not-working',
    q: 'rule not found error',
    expect: /troubleshooting|faq/,
  },
];

const TOP = 3;
const DOCS = join(__dirname, '../../content/docs');

function mdxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return mdxFiles(p);
    return name.endsWith('.mdx') ? [p] : [];
  });
}

function toIndex(file: string) {
  const raw = readFileSync(file, 'utf8');
  const fm = /^---\n([\s\S]*?)\n---/.exec(raw)?.[1] ?? '';
  const field = (k: string) =>
    new RegExp(`^${k}:\\s*['"]?(.*?)['"]?\\s*$`, 'm').exec(fm)?.[1] ?? '';
  const body = raw.slice(fm ? fm.length + 8 : 0).replace(/```[\s\S]*?```/g, '');
  const headings: { id: string; content: string }[] = [];
  const contents: { heading: string | undefined; content: string }[] = [];
  let heading: string | undefined;
  for (const block of body.split(/\n\s*\n/)) {
    const h = /^#{2,4}\s+(.+)$/m.exec(block);
    if (h) {
      heading = h[1].toLowerCase().replace(/[^a-z0-9]+/g, '-');
      headings.push({ id: heading, content: h[1] });
      continue;
    }
    const text = block.replace(/<[^>]+>/g, ' ').trim();
    if (text) contents.push({ heading, content: text });
  }
  const rel = relative(DOCS, file)
    .replace(/\.mdx$/, '')
    .replace(/(^|\/)index$/, '');
  const url = rel ? `/docs/${rel}` : '/docs';
  return {
    id: url,
    url,
    title: field('title') || 'Untitled',
    description: field('description'),
    structuredData: { headings, contents },
  };
}

const api = createSearchAPI('advanced', {
  language: 'english',
  indexes: mdxFiles(DOCS).map(toIndex),
});

async function topPages(q: string): Promise<string[]> {
  const pages: string[] = [];
  for (const r of await api.search(q)) {
    const url = r.url.split('#')[0];
    if (!pages.includes(url)) pages.push(url);
    if (pages.length === TOP) break;
  }
  return pages;
}

describe('docs findability (beginner questions → right page in top 3)', () => {
  it('misses only what the baseline lists', async () => {
    const misses: string[] = [];
    const report: string[] = [];
    for (const { id, q, expect: want } of QUESTIONS) {
      const pages = await topPages(q);
      const hit = pages.some((p) => want.test(p));
      if (!hit) misses.push(id);
      report.push(
        `${hit ? '✓' : '✗'} ${id.padEnd(14)} "${q}" → ${pages.join(', ') || '(nothing)'}`,
      );
    }
    const known = new Set<string>(baseline.misses);
    const newMisses = misses.filter((id) => !known.has(id));
    const fixed = [...known].filter((id) => !misses.includes(id));
    const score = `${QUESTIONS.length - misses.length}/${QUESTIONS.length} found`;
    expect(
      { newMisses, fixed },
      `${score}\n${report.join('\n')}\n\n` +
        'New miss: make the expected page easier to find (plain-words title, description or heading).\n' +
        'Fixed: remove it from src/__tests__/findability-baseline.json.',
    ).toEqual({ newMisses: [], fixed: [] });
  });
});
