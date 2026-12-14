#!/usr/bin/env -S npx tsx
/**
 * Build helper invoked by each package's `npm run build` script.
 *
 * Steps:
 *   1. Compile TypeScript via the package's `tsconfig.lib.json` to `<pkg>/dist/`.
 *   2. Copy publish-time assets (README, CHANGELOG, LICENSE, .npmignore,
 *      package.json) into `<pkg>/dist/`, and exclude what must never reach
 *      npm (source maps, AGENTS.md) — see steps 3 and 3b.
 *
 * After this runs, `<pkg>/dist/` is the publishable artifact:
 *   - `dist/src/index.js` etc. (matches the published `package.json`'s
 *     `main: "./src/index.js"` so consumer-facing paths are unchanged).
 *   - `dist/package.json`, `dist/README.md`, etc. at the dist root.
 *
 * Run from the package directory; intended to be invoked by Turbo via
 * the workspace's `build` task.
 */

import { spawnSync } from 'node:child_process';
import { transformSync } from 'esbuild';
import {
  cpSync,
  existsSync,
  mkdirSync,
  copyFileSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { resolve, join } from 'node:path';
import { lazifyExportBarrel } from './lib/lazify-export-barrel';
import { lazifyRuleBarrel } from './lib/lazify-rule-barrel';
import { overlayJs } from './lib/overlay-js';
import process from 'node:process';

const pkgDir = process.cwd();
const pkgJsonPath = resolve(pkgDir, 'package.json');
if (!existsSync(pkgJsonPath)) {
  console.error(`build-package: no package.json found in ${pkgDir}`);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
const distDir = resolve(pkgDir, 'dist');

// 1. Build OVER the prior output, never `rmSync(dist)` first. devkit#test
//    depends on devkit#build, so the pre-commit hook rebuilds devkit while
//    other processes (plugin tests, measurements, sibling worktrees' tools)
//    are reading its dist; deleting it up front made dist vanish for the whole
//    build. Files this build does not rewrite (removed sources) are pruned at
//    the end by mtime. Also drop the tsc incremental buildinfo, otherwise
//    `tsc --build` sees "up to date" and skips emit, and nothing gets rewritten.
const buildStartMs = Date.now();
const tsBuildInfo = resolve(pkgDir, '.tsbuildinfo');
if (existsSync(tsBuildInfo)) {
  rmSync(tsBuildInfo, { force: true });
}
mkdirSync(distDir, { recursive: true });

// 2. Produce dist/src.
//
//    Most packages are TypeScript and compile through the tsconfig below. A
//    package with no tsconfig at all is plain JavaScript that ships as written
//    (@interlace/eslint-formatter-sarif is a single .mjs): copy src/ minus its
//    tests and fall through to the same manifest rewrite as everyone else, so
//    it publishes through the one dist/ contract release.yml understands.
//    ponytail: a copy, not a bundler — there is nothing to transform.
const tsconfig = existsSync(resolve(pkgDir, 'tsconfig.lib.json'))
  ? 'tsconfig.lib.json'
  : existsSync(resolve(pkgDir, 'tsconfig.json'))
    ? 'tsconfig.json'
    : null;

if (tsconfig === null) {
  // A package with no src/ at all (the oxlint-plugin-* aliases: a manifest and
  // a one-line index.js) ships only root files named in `files`, which step 3
  // copies. Nothing to produce here.
  if (existsSync(resolve(pkgDir, 'src'))) {
    cpSync(resolve(pkgDir, 'src'), join(distDir, 'src'), {
      recursive: true,
      filter: (p) => !/\.(test|spec)\.[cm]?js$/.test(p),
    });
  }
} else {
  // Compile TypeScript. Use `tsc --build` so cross-package project
  // references resolve correctly (each plugin's tsconfig.lib.json
  // declares a `references: [{ path: "../eslint-devkit/tsconfig.lib.json" }]`
  // when it imports from devkit, and tsc --build walks the graph).
  // tsc --build is incremental and skips already-built upstream projects.

  const tscResult = spawnSync('npx', ['tsc', '--build', tsconfig], {
    cwd: pkgDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (tscResult.status !== 0) {
    console.error(
      `build-package(${pkg.name}): tsc failed with status ${tscResult.status}`,
    );
    process.exit(tscResult.status ?? 1);
  }

  // 2a. Ship checked-in declarations. tsc emits a .d.ts for every .ts it
  //     compiles but never copies a .d.ts it was given, so devkit's vendored
  //     AST and rule types (src/types/estree, scripts/vendor-estree-types.ts)
  //     would be referenced by the published declarations and missing from
  //     the tarball.
  const vendored = resolve(pkgDir, 'src', 'types', 'estree');
  if (existsSync(vendored)) {
    cpSync(vendored, join(distDir, 'src', 'types', 'estree'), {
      recursive: true,
    });
  }

  // 2b. Re-emit the JavaScript without comments.
  //
  //     JSDoc is 17% of the emitted .js across this ecosystem — 561 kB that no
  //     consumer ever reads, because nobody opens `node_modules/**/dist/*.js`.
  //     The same comments in the .d.ts ARE read: that is what powers editor
  //     hover docs, so they must survive.
  //
  //     `removeComments` cannot be set on the main build — it strips .d.ts
  //     comments too (verified: devkit's declarations drop 98 kB -> 31 kB and
  //     every hover doc disappears). Nor can the second pass write in place:
  //     these are composite projects, so `--declaration false` is rejected and
  //     tsc clobbers the good .d.ts. So: emit both to a scratch dir, then copy
  //     ONLY the .js back over dist. Same compiler, same input — the output is
  //     byte-identical apart from comments.
  //
  //     Costs ~1.5 s per package on a cold build; turbo caches it.
  //
  //     Note the per-file MIT headers go with the comments. The LICENSE file
  //     still ships at every package root, which is what the licence requires.
  const noCommentsDir = resolve(pkgDir, '.build-nocomments');
  rmSync(noCommentsDir, { recursive: true, force: true });
  const stripResult = spawnSync(
    'npx',
    [
      'tsc',
      '-p',
      tsconfig,
      '--removeComments',
      // tsconfig.lib.json now sets emitDeclarationOnly (pass 1 wants declarations
      // only). This pass is the ONLY producer of .js, so it must opt back in.
      '--emitDeclarationOnly',
      'false',
      // Also drops the `//# sourceMappingURL=` pragma, which `--removeComments`
      // leaves behind (tsc emits it separately). Without this the overlaid .js
      // would point at maps that step 3b deletes.
      '--sourceMap',
      'false',
      // Inline the TypeScript helpers instead of requiring them from `tslib`.
      // tslib was a NON-OPTIONAL peer of eslint-devkit, which every plugin then
      // had to declare as a dependency to satisfy — 27 manifests carrying a
      // 124 kB package so that 12 `require("tslib")` calls could resolve.
      // Inlining costs ~9.5 kB of emitted JS in devkit and lets tslib disappear
      // from every manifest. Only the SHIPPED javascript is re-emitted this way;
      // the workspace build that typecheck reads is untouched.
      '--importHelpers',
      'false',
      '--outDir',
      noCommentsDir,
      '--tsBuildInfoFile',
      join(noCommentsDir, '.tsbuildinfo'),
    ],
    { cwd: pkgDir, stdio: 'inherit', shell: process.platform === 'win32' },
  );

  if (stripResult.status === 0) {
    const copied = overlayJs(noCommentsDir, join(distDir, 'src'));
    if (copied === 0) {
      // tsc reported success yet produced no .js to copy back. That is a broken
      // build pipeline, not a degraded optimisation — failing here is the only
      // thing that surfaces it, since the gate that would catch commented output
      // runs in `npm run quality` and the release workflow, not on every build.
      console.error(
        `build-package(${pkg.name}): comment-strip pass reported success but emitted no .js.\n` +
          `  Expected files under ${noCommentsDir}/src matching dist/src.\n` +
          `  This is a build-pipeline bug — dist would ship commented JS silently.`,
      );
      process.exit(1);
    }
  } else {
    // The strip pass itself failed (bad tsconfig, tsc crash). That IS just a
    // degraded optimisation — warn and ship commented JS rather than blocking
    // every local build. Contrast the `copied === 0` branch above, where tsc
    // claimed success and produced nothing, which is a real defect.
    console.error(
      `build-package(${pkg.name}): comment-strip pass failed (status ${stripResult.status}); shipping commented JS.`,
    );
  }
  rmSync(noCommentsDir, { recursive: true, force: true });
}

// 3. Copy publish-time assets to the dist root.
//    package.json gets a path-rewrite pass: source main/types/exports point
//    at `./dist/src/...` so workspace symlinks resolve to the built artifact
//    without needing in-place .js files (the stale-build-artifacts guardrail
//    enforces no .js next to .ts in src/). The published tarball's root IS
//    `dist/`, so we strip the `dist/` prefix on copy.
//
//    AGENTS.md IS copied, but only the generated consumer guide
//    (scripts/generate-plugin-agents-md.ts). The hand-written contributor
//    file it replaced ("context for AI coding agents working on <pkg>", with
//    monorepo-root install steps) was wrong outside this repo and used to be
//    dropped here. check-published-artifacts.ts refuses any tarball AGENTS.md
//    that lacks the generator's marker, so the old behaviour cannot return.
//
//    CHANGELOG.md is not copied either. It was 225 kB across the ecosystem —
//    6% of everything we ship — and it is the one component that grows with
//    every release forever, so the share only increases. npm does not render
//    it on the package page; the history stays available on GitHub, in the
//    npm "Versions" tab, and in the changesets-generated release notes.
//    README.md is kept: it IS the npm package page.
//
//    Beyond those three, every root-level FILE named in the package's own
//    `files` array is copied. That list was hardcoded to exactly the three
//    above, which made it a third hand-maintained inventory beside `files`
//    and `exports` — and the three drifted: @interlace/eslint-formatter
//    declared `"./schema.json"` in `exports` AND `schema.json` in `files`,
//    the file existed, and it still never reached the tarball because this
//    array had not heard of it. The publish gate caught it; a consumer would
//    otherwise have got "Cannot find module" from a subpath the manifest
//    promised. Declaring a file in `files` is now enough.
//
//    Directory entries are skipped: `src/` and `dist/` are what this script
//    is producing, and CHANGELOG.md stays excluded for the size reason above
//    even when a package lists it.
const EXCLUDED_ASSETS = new Set(['CHANGELOG.md']);
const declaredFiles: string[] = Array.isArray(pkg.files) ? pkg.files : [];
const assets = [
  ...new Set([
    'README.md',
    'LICENSE',
    '.npmignore',
    ...declaredFiles.filter(
      (f) =>
        !f.includes('/') &&
        !f.includes('*') &&
        !EXCLUDED_ASSETS.has(f) &&
        existsSync(resolve(pkgDir, f)) &&
        statSync(resolve(pkgDir, f)).isFile(),
    ),
  ]),
];
for (const asset of assets) {
  const src = resolve(pkgDir, asset);
  if (existsSync(src)) {
    copyFileSync(src, join(distDir, asset));
  }
}

// 3a'. Prune what the steps above did not write: output of a removed source.
//     Here, not at the end: the minify/lazify steps below rewrite every .js
//     in place, stale ones included.
// ponytail: assumes every step rewrites its files (tsc emits all once
// .tsbuildinfo is gone; cpSync/copyFileSync stamp a new mtime). If a step ever
// skips an unchanged write, its file is pruned here and the publish checks fail.
const pruneStale = (dir: string): void => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) pruneStale(p);
    else if (statSync(p).mtimeMs < buildStartMs) rmSync(p, { force: true });
  }
};
pruneStale(distDir);

// 3b. Guarantee the tarball never carries source maps.
//
//     `tsconfig.base.json` sets `sourceMap: true`, so most packages emit
//     `.js.map` next to every rule — 322 kB across the ecosystem. Those maps
//     are DEAD ON ARRIVAL once published: `.npmignore` strips `*.ts`, so every
//     map points at a source file that isn't in the tarball.
//
//     They are deleted outright rather than excluded at pack time: a map is
//     only useful next to the source it maps to, `.npmignore` strips every
//     `*.ts`, and the comment-strip pass below rewrites the `.js` anyway — so
//     a retained map would be stale as well as unpublishable.
const emittedSrcDir = join(distDir, 'src');
const deleteMaps = (dir: string): void => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) deleteMaps(p);
    else if (entry.name.endsWith('.map')) rmSync(p, { force: true });
  }
};
if (existsSync(emittedSrcDir)) deleteMaps(emittedSrcDir);

// 3c. Prune generated declarations for the eslint-plugin-* packages.
//
//     A plugin is consumed by ESLint at runtime, not imported as a typed
//     library — nobody writes `import { noXyz } from 'eslint-plugin-foo'`.
//     But tsc still inlines every inferred rule-option type into the entry
//     declaration, and those files got huge: eslint-plugin-import-next ships
//     a 166 kB `index.d.ts`. Across the plugins that is 595 kB of types no
//     consumer reads.
//
//     They cannot simply be deleted. A TypeScript flat config
//     (`eslint.config.ts`) does `import plugin from 'eslint-plugin-foo'`, and
//     with no declaration that is error TS7016 under `noImplicitAny`
//     (verified). So the entry declarations are REPLACED by a hand-written
//     minimal one — ~350 bytes that types the plugin object shape, which is
//     all a config file ever touches.
//
//     `src/types/**` is preserved verbatim: 14 plugins expose it as a public
//     `./types` subpath export (`import type { NoUnsafeQueryOptions } from
//     'eslint-plugin-mongodb-security/types'`), and those ARE meant to be
//     imported. Only the plugin packages are pruned — @interlace/eslint-devkit
//     is a real library whose declarations are the product.
const isPluginPackage = String(pkg.name).startsWith('eslint-plugin-');

if (isPluginPackage && existsSync(emittedSrcDir)) {
  const MINIMAL_ENTRY_DTS = `// Minimal declaration written by scripts/build-package.ts.
//
// tsc's generated entry declaration inlined every inferred rule-option type
// (up to 166 kB per plugin) for an API no consumer calls directly. This types
// what a flat config actually touches. Per-rule option types remain available
// from the "./types" subpath export where a plugin provides one.
import type { Linter, Rule } from 'eslint';

export declare const rules: Record<string, Rule.RuleModule>;
export declare const configs: Record<string, Linter.Config>;
export declare const plugin: {
  meta: { name: string; version: string };
  rules: Record<string, Rule.RuleModule>;
};

declare const _default: typeof plugin;
export default _default;
`;

  const prune = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      const relative = p.slice(emittedSrcDir.length + 1);
      if (entry.isDirectory()) {
        if (relative !== 'types') prune(p); // keep the public ./types subpath
      } else if (entry.name.endsWith('.d.ts')) {
        rmSync(p, { force: true });
      }
    }
  };
  prune(emittedSrcDir);

  writeFileSync(join(emittedSrcDir, 'index.d.ts'), MINIMAL_ENTRY_DTS);
  // `./oxlint` re-exports the same plugin object.
  if (existsSync(join(emittedSrcDir, 'oxlint.js'))) {
    writeFileSync(join(emittedSrcDir, 'oxlint.d.ts'), MINIMAL_ENTRY_DTS);
  }
}

// 3d. Defer every rule module behind a getter on the entry's `rules` object.
//
//     A plugin barrel `require`s all of its rules at load. ESLint only ever
//     reads `plugin.rules[id]` for the rules a config ENABLES, so everything
//     else is parse-and-compile cost for code that never runs. Measured on a
//     7-plugin / 34-enabled-rule config: 184 rule modules loaded, 181 ms of
//     plugin load, against 34 modules and 8.5 ms once deferred — total ESLint
//     wall time 211 ms → 70 ms. On a preset that enables most of a plugin it is
//     a wash (59 vs 64 ms), never a loss.
//
//     Done to the ARTIFACT, not the source. Getters in `index.ts` would have to
//     call `require('./rules/x')`, and vitest runs the .ts directly — Node's
//     require can't resolve an extensionless specifier to a .ts file, so every
//     rule lookup throws under test while working perfectly once compiled.
//     Transforming the emitted CJS keeps source, types, and tests untouched.
//     `__tests__/lazy-rules-artifact.test.ts` locks the emitted shape.
//
//     `export { noAlgorithmNone } from './rules/...'` is public API in nine
//     plugins (jwt, vercel-ai, mcp-sdk, ...). tsc emits it as a getter over the
//     eager binding; that getter is pointed at the module instead and swaps
//     itself for a plain value on first read. Bindings referenced anywhere else
//     keep their eager require.
if (isPluginPackage) {
  const entry = join(emittedSrcDir, 'index.js');

  // Read first and let the read report absence, rather than `existsSync` then
  // `readFileSync` — that pair is a check-then-use race (CodeQL
  // js/file-system-race), and it is the same defect this ecosystem ships
  // `node-security/no-toctou-vulnerability` to catch. ENOENT here just means a
  // package with no compiled entry, which is not an error.
  let source: string | undefined;
  try {
    source = readFileSync(entry, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }

  if (source !== undefined) {
    const result = lazifyRuleBarrel(source);
    if (result) {
      const eager = join(emittedSrcDir, 'index.eager.js');
      copyFileSync(entry, eager);
      writeFileSync(entry, result.code);
      // Same shape as the eager barrel, rule objects identical by `===`.
      // `rules`, `plugin` and `configs` are rebuilt per barrel, so those are
      // compared key by key (configs point back at the plugin: hence `seen`).
      const check = spawnSync(
        process.execPath,
        [
          '-e',
          `const seen=new Set();
           const eq=(a,b,p)=>{if(a===b||seen.has(a))return;
             if(!a||!b||typeof a!=="object"||typeof b!=="object")throw new Error("export differs: "+p);
             seen.add(a);
             const x=Object.keys(a).sort().join(),y=Object.keys(b).sort().join();
             if(x!==y)throw new Error("keys differ: "+p);
             for(const k of Object.keys(b))eq(a[k],b[k],p+"."+k);};
           eq(require(process.argv[1]),require(process.argv[2]),"exports");`,
          entry,
          eager,
        ],
        { stdio: 'inherit' },
      );
      // Same exports is not enough: an unchanged barrel passes that too. The
      // rewrite must also load fewer rule modules on `require` — a matcher
      // that misses tsc's emit shape (it once skipped `var x_2 = require`)
      // otherwise ships a barrel that is lazy in name only.
      const rulesOnRequire = (file: string): number =>
        Number(
          spawnSync(
            process.execPath,
            [
              '-e',
              `require(process.argv[1]);process.stdout.write(String(Object.keys(require.cache).filter(f=>f.startsWith(process.argv[2])).length))`,
              file,
              join(emittedSrcDir, 'rules'),
            ],
            { encoding: 'utf8' },
          ).stdout,
        );
      const before = check.status === 0 ? rulesOnRequire(eager) : 0;
      const after = check.status === 0 ? rulesOnRequire(entry) : 0;
      rmSync(eager, { force: true });
      if (check.status !== 0) {
        console.error(
          `build-package(${pkg.name}): lazy rule barrel differs from eager.`,
        );
        process.exit(1);
      }
      if (!(after < before)) {
        console.error(
          `build-package(${pkg.name}): lazy rule barrel still loads ${after} rule modules on require (eager: ${before}); lazify-rule-barrel missed tsc's emit shape.`,
        );
        process.exit(1);
      }
      console.log(
        `build-package(${pkg.name}): deferred ${result.deferred} rules behind getters (rule modules on require: ${before} -> ${after}).`,
      );
    } else {
      // Not fatal — a plugin can legitimately have no matching barrel — but it
      // means this plugin silently keeps paying full load cost, so say so.
      console.warn(
        `build-package(${pkg.name}): rule barrel not recognised; rules stay eager.`,
      );
    }
  }
}

// 3d'. Lazy root barrel for @interlace/eslint-devkit.
//
//     Every plugin imports devkit's root (1,559 imports), and tsc's `export *`
//     is an eager require: all 55 modules, 31-42 ms, for the 2-5 a plugin uses.
//     See scripts/lib/lazify-export-barrel.ts. The result is checked against
//     the eager barrel in a fresh process — same keys, same values by identity —
//     and the build fails rather than ship a barrel that differs.
if (pkg.name === '@interlace/eslint-devkit') {
  const entry = join(emittedSrcDir, 'index.js');
  const eager = join(emittedSrcDir, 'index.eager.js');
  const result = lazifyExportBarrel(entry);
  if (!result) {
    console.error(
      `build-package(${pkg.name}): could not map every root export to a module; barrel stays eager.`,
    );
    process.exit(1);
  }
  copyFileSync(entry, eager);
  writeFileSync(entry, result.code);
  const check = spawnSync(
    process.execPath,
    [
      '-e',
      `const l=require(process.argv[1]),e=require(process.argv[2]);
       const a=Object.keys(l).sort().join(),b=Object.keys(e).sort().join();
       if(a!==b)throw new Error("export keys differ");
       for(const k of Object.keys(e))if(l[k]!==e[k])throw new Error("export differs: "+k);`,
      entry,
      eager,
    ],
    { stdio: 'inherit' },
  );
  rmSync(eager, { force: true });
  if (check.status !== 0) {
    console.error(
      `build-package(${pkg.name}): lazy barrel differs from eager.`,
    );
    process.exit(1);
  }
  console.log(
    `build-package(${pkg.name}): ${result.deferred} exports behind getters over ${result.modules} modules.`,
  );
}

// 3e. Strip whitespace from the shipped JavaScript.
//
//     tsc emits 4-space-indented output, and indentation alone is ~32% of a
//     compiled rule file. Step 2b already removed the comments; this removes
//     the layout. Measured on eslint-plugin-secure-coding: 448 kB -> 263 kB of
//     src, -41%, which is most of what a full minifier would get.
//
//     Deliberately NOT a minifier. `minifyWhitespace` only — identifiers keep
//     their names, string contents are untouched, and the syntax tree is not
//     rewritten. That matters concretely: rule `meta` (messages, schema, docs
//     URLs) is read by the docs site and `--print-config`, and mangling would
//     also make a stack trace from inside a rule unreadable for the sake of
//     another ~11 points. Verified on the published 3.4.3 artifact: identical
//     lint findings, and all 28 rules' meta/messages/fixable/configs
//     byte-identical.
//
//     Runs AFTER 3d on purpose — the rule-barrel transform pattern-matches
//     tsc's emitted shape and would not match once the layout is gone.
const collectJsFiles = (dir: string, into: string[] = []): string[] => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) collectJsFiles(p, into);
    else if (entry.name.endsWith('.js')) into.push(p);
  }
  return into;
};

// Root-level .js named in `files` ships too (the oxlint-plugin-* aliases are
// nothing else), so it gets the same treatment as compiled output.
const rootJs = readdirSync(distDir)
  .filter((f) => f.endsWith('.js'))
  .map((f) => join(distDir, f));
if (existsSync(emittedSrcDir) || rootJs.length > 0) {
  // Transform everything BEFORE writing anything. Transforming and writing in
  // one pass looks equivalent and is not: a throw on file N leaves files 1..N-1
  // already written in stripped form, so `dist` ends up half-stripped while the
  // catch below reports "shipping indented JS". The artifact gate would then
  // flag the unstripped remainder and contradict the build log. Buffering costs
  // ~2 MB for the largest package and makes the pass all-or-nothing.
  try {
    const files = [
      ...(existsSync(emittedSrcDir) ? collectJsFiles(emittedSrcDir) : []),
      ...rootJs,
    ];
    let before = 0;
    let after = 0;
    const pending: { path: string; code: string }[] = [];

    for (const p of files) {
      const original = readFileSync(p, 'utf8');
      const { code } = transformSync(original, {
        loader: 'js',
        minifyWhitespace: true,
      });
      before += Buffer.byteLength(original);
      after += Buffer.byteLength(code);
      pending.push({ path: p, code });
    }

    for (const { path, code } of pending) writeFileSync(path, code);

    if (before > 0) {
      const saved = (((before - after) / before) * 100).toFixed(0);
      console.log(
        `build-package(${pkg.name}): stripped JS whitespace — ${(before / 1024).toFixed(0)} kB -> ${(after / 1024).toFixed(0)} kB (-${saved}%).`,
      );
    }
  } catch (error) {
    // Same posture as the comment-strip pass: a degraded optimisation, not a
    // broken build. Nothing has been written at this point, so the claim below
    // is accurate — every .js still carries tsc's layout.
    console.error(
      `build-package(${pkg.name}): whitespace strip failed (${(error as Error).message}); shipping indented JS.`,
    );
  }
}

const stripDistPrefix = (value: unknown): unknown => {
  if (typeof value === 'string') return value.replace(/^\.\/dist\//, './');
  if (Array.isArray(value)) return value.map(stripDistPrefix);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        stripDistPrefix(v),
      ]),
    );
  }
  return value;
};

// `CHANGELOG.md` is dropped for the size reason above, and `dist/` is a no-op
// entry (the tarball root IS dist, so it can never match). AGENTS.md stays: it
// is the generated consumer guide.
const DROPPED_FILE_ENTRIES = new Set(['CHANGELOG.md', 'dist/', 'dist']);
const publishedFiles = Array.isArray(pkg.files)
  ? (pkg.files as string[]).filter((f) => !DROPPED_FILE_ENTRIES.has(f))
  : pkg.files;

// Fields that exist only to build the package. `scripts` (build/test/typecheck)
// and `devDependencies` cannot do anything in a consumer's node_modules — npm
// never runs them and never installs them — but they ship in every manifest,
// clutter the npm page's dependency section, and get picked up by SCA tools
// scanning installed manifests. None of our packages declares a lifecycle hook
// (preinstall/postinstall/prepare/...), so nothing observable changes.
const BUILD_ONLY_FIELDS = ['scripts', 'devDependencies'] as const;

const publishedPkg: Record<string, unknown> = {
  ...pkg,
  ...(publishedFiles ? { files: publishedFiles } : {}),
  main: stripDistPrefix(pkg.main),
  types: stripDistPrefix(pkg.types),
  exports: stripDistPrefix(pkg.exports),
};
for (const field of BUILD_ONLY_FIELDS) delete publishedPkg[field];

writeFileSync(
  join(distDir, 'package.json'),
  JSON.stringify(publishedPkg, null, 2) + '\n',
);

console.log(`build-package(${pkg.name}@${pkg.version}): wrote ${distDir}`);
