/**
 * Grades our rules by the competitors' own tests (PRINCIPLES.md: drop-in
 * compatibility graded by the incumbent's own tests).
 *
 * Fetches eslint-plugin-unicorn, SonarJS and eslint-plugin-promise at the commit their installed npm
 * release was cut from, into node_modules/.cache (never committed: SonarJS is
 * source-available, so only pass/fail counts leave this script). Each
 * competitor test file is imported with its tester swapped for a shim that
 * records the valid/invalid cases; the cases then run through ESLint's Linter
 * against the rule(s) of ours the gap list maps to it.
 *
 * A case passes when ours agrees on report vs no report. Message ids, counts,
 * locations and fix output are not compared (their messages are theirs).
 * ponytail: report/no-report only; compare error counts once the 100% floor holds.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire, register } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Linter } from 'eslint';
import tsParser from '@typescript-eslint/parser';
import globals from 'globals';

type Case = {
  code: string;
  filename?: string;
  options?: unknown[];
  languageOptions?: Record<string, any>;
  language?: string;
};
type Suite = {
  valid: (string | Case)[];
  invalid: (string | Case)[];
  languageOptions?: Record<string, any>;
  typeAware?: boolean;
};
export type Parity = {
  ours: string;
  total: number;
  passed: number;
  skipped: Record<string, number>;
};

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'node_modules/.cache/quality-parity');
const SONAR_RULES = 'packages/analysis/src/jsts/rules';

// The commit each installed release was cut from (`npm view <pkg>@<version> gitHead`).
export const PINS: Record<string, [version: string, sha: string]> = {
  'eslint-plugin-unicorn': [
    '80.0.0',
    '1b9b0f33fbb824fac337bc1157449079804a244e',
  ],
  'eslint-plugin-sonarjs': [
    '4.2.3',
    '8a0a31290f3e2c7e53242dae882078747b354f94',
  ],
  'eslint-plugin-promise': [
    '7.3.0',
    'f1dd60596f7cf0d01eb1d208f2cfd07ff76ffa57',
  ],
};
function pin(pkg: string): string {
  // The lockfile, not node_modules: a stale local install must not move the pin.
  const installed = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'),
  ).packages[`node_modules/${pkg}`].version;
  const [version, sha] = PINS[pkg];
  if (installed !== version)
    throw new Error(
      `${pkg} ${installed} is locked but PINS names ${version}: set PINS from \`npm view ${pkg}@${installed} gitHead\``,
    );
  return sha;
}

function fetchAt(repo: string, sha: string, patterns: string[]): string {
  const dir = path.join(CACHE, `${path.basename(repo)}-${sha.slice(0, 12)}`);
  if (fs.existsSync(path.join(dir, '.done'))) return dir;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const git = (...a: string[]) =>
    execFileSync('git', ['-C', dir, ...a], { stdio: 'ignore' });
  git('init', '-q');
  git('remote', 'add', 'origin', `https://github.com/${repo}.git`);
  git('sparse-checkout', 'set', '--no-cone', ...patterns);
  git('fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', sha);
  git('checkout', '-q', 'FETCH_HEAD');
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(dir, '.done'), sha);
  return dir;
}

// ── shims served in place of the competitors' test harnesses ──
const SHIMS: Record<string, string> = {
  'unicorn-test': `
    const P = { get suites() { return globalThis.__parity.suites; }, get pending() { return globalThis.__parity.pending; } };
    const push = (t, parser) => P.suites.push({ valid: t.valid ?? [], invalid: t.invalid ?? [],
      languageOptions: { ...t.testerOptions?.languageOptions, ...(parser && { parser: { __parser: parser } }) } });
    export { default as parsers } from 'parity-shim:parsers';
    export const languages = new Proxy({}, { get: (_, name) => ({ __language: name }) });
    export const avoidTestTitleConflict = (t) => t;
    export const normalizeTestCase = (t) => (typeof t === 'string' ? { code: t } : t);
    export function getTester() {
      const test = (t) => push(t);
      test.snapshot = (t) => push(t);
      for (const p of ['typescript', 'vue', 'svelte', 'html', 'babel']) test[p] = (t) => push(t, p);
      return { test, ruleId: '', rule: {} };
    }`,
  parsers: `
    const parser = (name) => ({ __parser: name, mergeParserOptions: (o) => o });
    export default new Proxy({}, { get: (_, name) => parser(name) });
    export const typescriptEslintParser = parser('typescript'), vueEslintParser = parser('vue'),
      svelteEslintParser = parser('svelte'), htmlEslintParser = parser('html');`,
  'sonar-tester': `
    const P = { get suites() { return globalThis.__parity.suites; }, get pending() { return globalThis.__parity.pending; } };
    class T { constructor() { this.typeAware = false; }
      run(_n, _r, t) { P.suites.push({ valid: t.valid ?? [], invalid: t.invalid ?? [], typeAware: this.typeAware }); } }
    export class DefaultParserRuleTester extends T {}
    export class NoTypeCheckingRuleTester extends T {}
    export class RuleTester extends T { constructor() { super(); this.typeAware = true; } }`,
  'node-test': `
    const P = { get suites() { return globalThis.__parity.suites; }, get pending() { return globalThis.__parity.pending; } };
    const run = (_n, a, b) => { const fn = typeof a === 'function' ? a : b;
      if (fn) P.pending.push(Promise.resolve().then(() => fn({ skip() {}, todo() {}, mock: {} })).catch(() => {})); };
    const noop = () => {};
    Object.assign(run, { skip: noop, todo: noop, only: run });
    export const test = run, it = run, describe = run;
    export const before = noop, after = noop, beforeEach = noop, afterEach = noop, mock = {}, snapshot = {};
    export default run;`,
  outdent: `
    function outdent(strings, ...values) {
      const text = typeof strings === 'string' ? strings : strings.reduce((s, str, i) => s + str + (i < values.length ? values[i] : ''), '');
      const lines = text.replace(/^\\n/, '').replace(/\\n[\\t ]*$/, '').split('\\n');
      const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^[\\t ]*/)[0].length));
      return lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0)).join('\\n');
    }
    outdent.string = (s) => outdent(s);
    export { outdent }; export default outdent;`,
  // Upstream tests that spawn node on the plugin root would load it unshimmed; refuse instead.
  'child-process': `export function execFileSync() { throw new Error('parity: no subprocesses'); }
    export const spawnSync = execFileSync, execSync = execFileSync; export default { execFileSync, spawnSync, execSync };`,
  empty: `export const rule = {}; export default { rules: new Proxy({}, { get: () => ({}) }) };`,
};

const HOOKS = `
  const SHIM = 'parity-shim:';
  export async function resolve(spec, ctx, next) {
    const from = ctx.parentURL ?? '';
    if (!from.includes('/quality-parity/')) return next(spec, ctx);
    const shim =
      spec.endsWith('/utils/test.js') ? 'unicorn-test' :
      spec.endsWith('testers/rule-tester.js') ? 'sonar-tester' :
      spec.endsWith('/parsers.js') ? 'parsers' :
      spec === 'node:test' ? 'node-test' :
      spec === 'outdent' ? 'outdent' :
      spec === 'node:child_process' ? 'child-process' :
      ['./rule.js', './index.js', '../index.js'].includes(spec) ? 'empty' : null;
    return shim ? { url: SHIM + shim, shortCircuit: true } : next(spec, ctx);
  }
  export async function load(url, ctx, next) {
    if (!url.startsWith(SHIM)) return next(url, ctx);
    return { format: 'module', source: ${JSON.stringify(SHIMS)}[url.slice(SHIM.length)], shortCircuit: true };
  }`;

async function capture(file: string): Promise<Suite[] | string> {
  const P = ((globalThis as any).__parity = {
    suites: [] as Suite[],
    pending: [] as Promise<unknown>[],
  });
  try {
    await import(pathToFileURL(file).href);
    while (P.pending.length) await Promise.all(P.pending.splice(0));
  } catch (error) {
    if (!P.suites.length)
      if (process.env.PARITY_DEBUG)
        console.error(file, String(error).split('\n')[0]);
    return `load error: ${(error as any)?.code ?? (error as Error)?.name}`;
  }
  return P.suites;
}

// eslint-plugin-promise tests are CommonJS (`require('./rule-tester')`), which the ESM
// hooks above do not see: run them as a function with a require that swaps the tester.
function capturePromise(file: string): Suite[] | string {
  const suites: Suite[] = [];
  const toFlat = (c: any) => {
    if (typeof c === 'string' || !c) return c;
    const { parserOptions, globals: g, env, ...rest } = c;
    const envGlobals = Object.assign(
      {},
      ...Object.keys(env ?? {}).map((k) => (globals as any)[k]),
    );
    const extra = { ...envGlobals, ...g };
    return {
      ...rest,
      languageOptions: {
        ...rest.languageOptions,
        ...parserOptions,
        ...(Object.keys(extra).length && {
          globals: { ...BASE.globals, ...extra },
        }),
      },
    };
  };
  function RuleTester(config: any = {}) {
    return {
      run(_n: string, _r: unknown, t: Suite) {
        suites.push({
          valid: t.valid.map(toFlat),
          invalid: t.invalid.map(toFlat),
          languageOptions: toFlat(config)?.languageOptions,
        });
      },
    };
  }
  const real = createRequire(file);
  const req = (spec: string) =>
    spec === './rule-tester'
      ? { RuleTester }
      : spec.startsWith('../')
        ? { rules: {} }
        : real(spec);
  try {
    new Function('require', 'module', 'exports', fs.readFileSync(file, 'utf8'))(
      req,
      { exports: {} },
      {},
    );
  } catch (error) {
    if (!suites.length) return `load error: ${(error as Error)?.name}`;
  }
  return suites;
}

const linter = new Linter({ configType: 'flat' });
const BASE = {
  ecmaVersion: 'latest' as const,
  sourceType: 'module' as const,
  globals: { ...globals.builtin, ...globals.node, ...globals.browser },
  parserOptions: { ecmaFeatures: { jsx: true } },
};

/** `true` pass, `false` fail, string = skipped with reason. */
function runCase(
  raw: string | Case,
  shouldReport: boolean,
  suite: Suite,
  plugins: Record<string, any>,
  ruleIds: string[],
  defaultParser: unknown,
  defaultFile: string,
): boolean | string {
  const c: Case = typeof raw === 'string' ? { code: raw } : raw;
  if (suite.typeAware) return 'type-aware tester';
  if (c.language || c.languageOptions?.__language) return 'non-JS language';
  if (c.options?.length) return 'competitor options';
  const lo = { ...suite.languageOptions, ...c.languageOptions };
  const p = lo.parser?.__parser;
  if (p && p !== 'typescript') return `${p} parser`;
  const parser = p === 'typescript' ? tsParser : (lo.parser ?? defaultParser);
  delete lo.parser;
  if (!ruleIds.length) return false;
  const filename = c.filename ? path.basename(c.filename) : defaultFile;
  let messages;
  try {
    messages = linter.verify(
      c.code,
      [
        {
          // ESLint 9+ skips .ts/.tsx unless a pattern names them: with '**/*' every
          // sonarjs case came back "No matching configuration" and graded as no-report.
          files: ['**/*.{js,jsx,mjs,cjs,ts,tsx}'],
          plugins,
          languageOptions: { ...BASE, ...lo, ...(parser ? { parser } : {}) },
          rules: Object.fromEntries(ruleIds.map((id) => [id, 'error'])),
        },
      ],
      { filename },
    );
  } catch (error) {
    return `crash: ${(error as Error)?.name}`;
  }
  if (messages.some((m) => m.fatal)) return 'parse error';
  const reported = messages.some((m) => ruleIds.includes(m.ruleId ?? ''));
  return reported === shouldReport;
}

/**
 * rows: competitor rule id → our rule ids ('' = not mapped, cases counted as failing).
 * Returns per competitor rule id the pass counts over the cases it could run.
 */
export async function measureParity(
  rows: { id: string; ours: string }[],
): Promise<Record<string, Parity>> {
  register(`data:text/javascript,${encodeURIComponent(HOOKS)}`);
  const unicornDir = fetchAt(
    'sindresorhus/eslint-plugin-unicorn',
    pin('eslint-plugin-unicorn'),
    ['/test/'],
  );
  const sonarDir = fetchAt(
    'SonarSource/SonarJS',
    pin('eslint-plugin-sonarjs'),
    [`/${SONAR_RULES}/*/unit.test.ts`, `/${SONAR_RULES}/*/meta.ts`],
  );
  const promiseDir = fetchAt(
    'eslint-community/eslint-plugin-promise',
    pin('eslint-plugin-promise'),
    ['/__tests__/'],
  );
  const sonarFile = new Map<string, string>();
  for (const s of fs.readdirSync(path.join(sonarDir, SONAR_RULES))) {
    const meta = path.join(sonarDir, SONAR_RULES, s, 'meta.ts');
    const id =
      fs.existsSync(meta) &&
      fs.readFileSync(meta, 'utf8').match(/eslintId = '([^']+)'/)?.[1];
    if (id)
      sonarFile.set(id, path.join(sonarDir, SONAR_RULES, s, 'unit.test.ts'));
  }

  const out: Record<string, Parity> = {};
  for (const { id, ours } of rows) {
    const [vendor, name] = id.split('/');
    const file =
      vendor === 'unicorn'
        ? path.join(unicornDir, 'test', `${name}.js`)
        : vendor === 'promise'
          ? path.join(promiseDir, '__tests__', `${name}.js`)
          : sonarFile.get(name);
    const r: Parity = { ours, total: 0, passed: 0, skipped: {} };
    out[id] = r;
    if (!file || !fs.existsSync(file)) {
      r.skipped['no upstream test file'] = 1;
      continue;
    }
    const suites =
      vendor === 'promise' ? capturePromise(file) : await capture(file);
    if (typeof suites === 'string') {
      r.skipped[suites] = 1;
      continue;
    }
    const ourIds = ours.split(' ').filter(Boolean);
    const plugins = Object.fromEntries(
      await Promise.all(
        [...new Set(ourIds.map((o) => o.split('/')[0]))].map(async (p) => [
          p,
          (await import(`eslint-plugin-${p}`)).default,
        ]),
      ),
    );
    const defaultParser = vendor === 'sonarjs' ? tsParser : undefined;
    const defaultFile = vendor === 'sonarjs' ? 'file.tsx' : 'file.js';
    for (const suite of suites)
      for (const [list, shouldReport] of [
        [suite.valid, false],
        [suite.invalid, true],
      ] as const)
        for (const c of list) {
          const res = runCase(
            c,
            shouldReport,
            suite,
            plugins,
            ourIds,
            defaultParser,
            defaultFile,
          );
          if (typeof res === 'string')
            r.skipped[res] = (r.skipped[res] ?? 0) + 1;
          else {
            r.total++;
            if (res) r.passed++;
            // PARITY_DEBUG=<competitor id>: print the failing cases (unicorn is MIT; sonarjs stays local).
            else if (process.env.PARITY_DEBUG === id)
              console.error(
                `${shouldReport ? 'missed' : 'false report'}:`,
                typeof c === 'string' ? c : c.code,
              );
          }
        }
  }
  return out;
}
