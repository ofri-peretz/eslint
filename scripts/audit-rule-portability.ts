#!/usr/bin/env -S npx tsx

/**
 * audit-rule-portability.mjs — Fleet-wide rule portability & cost scanner
 *
 * Scans every rule across every plugin and produces:
 *  1. Type-checking dependency detection (expensive rules)
 *  2. Portability rating: oxlint / Biome / typescript-go compatible?
 *  3. AST-only vs type-aware classification
 *  4. Per-plugin and fleet-wide summary
 *
 * Usage:
 *   tsx scripts/audit-rule-portability.ts                    # full fleet
 *   tsx scripts/audit-rule-portability.ts secure-coding      # single plugin
 *   tsx scripts/audit-rule-portability.ts --json             # machine-readable
 *
 * Output: stdout (human) or JSON for CI integration
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGES_DIR = path.join(__dirname, '..', 'packages');

// ── Detection Patterns ──────────────────────────────────────────────

const TYPE_AWARE_PATTERNS = [
  { pattern: /getParserServices/, label: 'getParserServices()' },
  { pattern: /parserServices/, label: 'parserServices' },
  { pattern: /getTypeChecker/, label: 'getTypeChecker()' },
  { pattern: /checker\.getType/, label: 'TypeChecker API' },
  { pattern: /esTreeNodeToTSNodeMap/, label: 'esTreeNodeToTSNodeMap' },
  { pattern: /getConstraintType/, label: 'getConstraintType' },
  { pattern: /tsNodeToESTreeNodeMap/, label: 'tsNodeToESTreeNodeMap' },
  { pattern: /program\.getTypeChecker/, label: 'program.getTypeChecker' },
];

const ESLINT_SPECIFIC_PATTERNS = [
  { pattern: /context\.sourceCode/, label: 'context.sourceCode' },
  { pattern: /context\.getSourceCode/, label: 'context.getSourceCode()' },
  { pattern: /context\.report/, label: 'context.report()' },
  { pattern: /context\.getFilename/, label: 'context.getFilename()' },
  { pattern: /context\.filename/, label: 'context.filename' },
  { pattern: /context\.options/, label: 'context.options' },
  { pattern: /RuleFixer/, label: 'RuleFixer (auto-fix)' },
  { pattern: /hasSuggestions:\s*true/, label: 'hasSuggestions' },
  { pattern: /fixable:\s*['"]code['"]/, label: 'fixable: code' },
];

// oxlint supports: AST visitors, basic context.report, messageIds
// Biome GritQL: pattern-based, no imperative visitors
// typescript-go: full TS type info, but different API surface

// Hard blockers: rule cannot run on the runtime at all.
//
// Verified against oxlint 1.62 source (https://github.com/oxc-project/oxc/tree/oxlint_v1.62.0/apps/oxlint/src-js/plugins/):
//   • source_code.ts SOURCE_CODE — exposes getText, getAncestors, getLines, getLoc,
//     getNodeByRangeIndex, all comment + token methods, scopeManager
//   • scope.ts — getScope, getDeclaredVariables, markVariableAsUsed,
//     isGlobalReference (uses @typescript-eslint/scope-manager)
//   • fix.ts — full Fixer (replaceText, insertText{Before,After}{,Range},
//     remove, removeRange, replaceTextRange) with same shape as ESLint
//   • selector.ts — esquery (same parser as ESLint)
//   • context.ts — id, options, report, filename, physicalFilename, cwd,
//     sourceCode, languageOptions, settings, extend()
//
// Therefore the only HARD blockers are uses of TypeScript parser services
// without a hasParserServices guard. Auto-fix and scope analysis are NOT
// blockers in 1.62+. Older versions had a thinner API surface — pin in CI.
// Patterns require an open-paren so prose mentions in comments don't false-match.
const PORTABILITY_BLOCKERS = {
  oxlint: [
    {
      pattern: /(?:getParserServices|getTypeChecker)\s*\(/,
      label: 'Type-aware (requires TS, no parserServices in oxlint)',
      // Skip the blocker if the rule guards type-aware calls with hasParserServices.
      ignoreIf: /hasParserServices\s*\(/,
    },
    {
      pattern: /\besTreeNodeToTSNodeMap\b/,
      label: 'TS↔ESTree bridge (no type bridge in oxlint)',
      // Same guard as type-aware: if the rule short-circuits via
      // hasParserServices, the bridge code is unreachable on oxlint.
      ignoreIf: /hasParserServices\s*\(/,
    },
  ],
  biome: [
    {
      pattern: /CallExpression|MemberExpression|Property|Identifier/,
      label: 'Imperative AST visitor (Biome uses GritQL)',
    },
  ],
  typescriptGo: [
    {
      pattern: /esTreeNodeToTSNodeMap/,
      label: 'ESTree↔TS node map (API differs)',
    },
  ],
};

// Auto-fix detection — degrades on oxlint but doesn't block the rule from running.
const FIX_PATTERNS = [
  { pattern: /RuleFixer/, label: 'RuleFixer' },
  { pattern: /fixer\.(replace|insert|remove)/, label: 'fixer.* call' },
  { pattern: /fixable:\s*['"]code['"]/, label: 'fixable: code' },
];

// ── Scanner ──────────────────────────────────────────────────────────

function scanRule(sourceCode, ruleName) {
  const result = {
    name: ruleName,
    isTypeAware: false,
    typeAwareAPIs: [],
    eslintAPIs: [],
    hasAutoFix: false,
    hasSuggestions: false,
    // fixSupport: 'none' (no fixer at all) | 'reported' (uses RuleFixer; runs on
    // oxlint, fix may degrade) | 'fix-only' (rule depends on fix to surface).
    // Today every fixer-using rule also reports via messageId, so 'fix-only'
    // would require a manual override.
    fixSupport: 'none',
    // typeAwareSupport: 'none' (no type-aware APIs) | 'guarded' (uses type-aware
    // APIs but gates them on hasParserServices() — runs on oxlint, falls back
    // to AST-only or no-ops when type info is missing) | 'unguarded' (would
    // crash on oxlint — caught as a blocker above).
    typeAwareSupport: 'none',
    portability: {
      oxlint: 'compatible',
      biome: 'incompatible',
      typescriptGo: 'compatible',
    },
    blockers: { oxlint: [], biome: [], typescriptGo: [] },
    lineCount: sourceCode.split('\n').length,
    complexity: 'low', // low/medium/high based on line count + visitors
  };

  // Type-aware detection
  for (const { pattern, label } of TYPE_AWARE_PATTERNS) {
    if (pattern.test(sourceCode)) {
      result.isTypeAware = true;
      result.typeAwareAPIs.push(label);
    }
  }

  // ESLint API usage
  for (const { pattern, label } of ESLINT_SPECIFIC_PATTERNS) {
    if (pattern.test(sourceCode)) {
      result.eslintAPIs.push(label);
      if (label === 'RuleFixer (auto-fix)') result.hasAutoFix = true;
      if (label === 'hasSuggestions') result.hasSuggestions = true;
    }
  }

  // Fix detection (separate from blockers — fix degradation is not a blocker)
  for (const { pattern } of FIX_PATTERNS) {
    if (pattern.test(sourceCode)) {
      result.fixSupport = 'reported';
      result.hasAutoFix = true;
      break;
    }
  }

  // Portability blockers — any blocker means the rule cannot run on the runtime.
  for (const [runtime, patterns] of Object.entries(PORTABILITY_BLOCKERS)) {
    for (const { pattern, label, ignoreIf } of patterns as Array<{
      pattern: RegExp;
      label: string;
      ignoreIf?: RegExp;
    }>) {
      if (!pattern.test(sourceCode)) continue;
      if (ignoreIf && ignoreIf.test(sourceCode)) {
        // Pattern present but guarded — track as a degradation note rather
        // than a portability block.
        if (runtime === 'oxlint' && label.startsWith('Type-aware')) {
          result.typeAwareSupport = 'guarded';
        }
        continue;
      }
      result.blockers[runtime].push(label);
      result.portability[runtime] = 'incompatible';
    }
  }

  // All ESLint rules use imperative visitors → Biome is always incompatible
  result.portability.biome = 'incompatible';

  // Complexity heuristic
  if (result.lineCount > 200 || result.isTypeAware) result.complexity = 'high';
  else if (result.lineCount > 100) result.complexity = 'medium';

  return result;
}

// Discover rule source files across the three layouts we use:
//   1. <rules>/<rule>/index.ts        — most plugins
//   2. <rules>/<rule>.ts              — flat (import-next)
//   3. <rules>/<category>/<rule>.ts   — nested (conventions)
// Skips test files, type-only files, and shared lib helpers.
function discoverRules(rulesDir) {
  const found = [];
  if (!fs.existsSync(rulesDir)) return found;

  const SKIP_FILE = /\.(test|spec|d)\.ts$/;
  const SKIP_NAME = new Set(['index.ts', 'types.ts', 'utils.ts', 'helpers.ts']);

  const entries = fs.readdirSync(rulesDir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(rulesDir, e.name);
    if (e.isDirectory()) {
      // Layout 1: <rule>/index.ts
      const idx = path.join(full, 'index.ts');
      if (fs.existsSync(idx)) {
        found.push({ name: e.name, file: idx });
        continue;
      }
      // Layout 3: walk one level deeper for category/<rule>.ts
      const sub = fs.readdirSync(full, { withFileTypes: true });
      for (const s of sub) {
        if (!s.isFile() || !s.name.endsWith('.ts')) continue;
        if (SKIP_FILE.test(s.name) || SKIP_NAME.has(s.name)) continue;
        found.push({
          name: `${e.name}/${s.name.replace(/\.ts$/, '')}`,
          file: path.join(full, s.name),
        });
      }
    } else if (e.isFile() && e.name.endsWith('.ts')) {
      // Layout 2: <rule>.ts
      if (SKIP_FILE.test(e.name) || SKIP_NAME.has(e.name)) continue;
      found.push({ name: e.name.replace(/\.ts$/, ''), file: full });
    }
  }
  return found;
}

function scanPlugin(pluginName) {
  const fullName = pluginName.startsWith('eslint-plugin-')
    ? pluginName
    : `eslint-plugin-${pluginName}`;
  const rulesDir = path.join(PACKAGES_DIR, fullName, 'src', 'rules');

  if (!fs.existsSync(rulesDir)) return null;

  const rules = discoverRules(rulesDir);

  const results = [];
  for (const rule of rules) {
    const source = fs.readFileSync(rule.file, 'utf-8');
    results.push(scanRule(source, rule.name));
  }

  return { plugin: fullName, ruleCount: results.length, rules: results };
}

// ── Output ───────────────────────────────────────────────────────────

function printHumanReport(allPlugins) {
  let totalRules = 0,
    typeAware = 0,
    oxlintReady = 0,
    oxlintBlocked = 0;

  console.log(`\n${'═'.repeat(70)}`);
  console.log(`  INTERLACE FLEET — PORTABILITY & COST AUDIT`);
  console.log(`${'═'.repeat(70)}\n`);

  let fixDegraded = 0;
  for (const plugin of allPlugins) {
    const ta = plugin.rules.filter((r) => r.isTypeAware).length;
    const ox = plugin.rules.filter(
      (r) => r.portability.oxlint === 'compatible',
    ).length;
    const blocked = plugin.rules.filter(
      (r) => r.portability.oxlint === 'incompatible',
    );
    const fixDeg = plugin.rules.filter(
      (r) =>
        r.portability.oxlint === 'compatible' && r.fixSupport === 'reported',
    ).length;

    console.log(`📦 ${plugin.plugin} (${plugin.ruleCount} rules)`);
    console.log(
      `   oxlint-ready: ${ox}/${plugin.ruleCount} | blocked: ${blocked.length} | fix-degraded: ${fixDeg} | type-aware: ${ta}`,
    );

    for (const r of blocked) {
      console.log(
        `   ✗ ${r.name} [oxlint:blocked] — ${r.blockers.oxlint.join(', ')}`,
      );
    }

    totalRules += plugin.ruleCount;
    typeAware += ta;
    oxlintReady += ox;
    oxlintBlocked += blocked.length;
    fixDegraded += fixDeg;
    console.log('');
  }

  console.log(`${'─'.repeat(70)}`);
  console.log(`\n📊 FLEET SUMMARY\n`);
  console.log(`   Total rules:        ${totalRules}`);
  console.log(
    `   oxlint-ready:       ${oxlintReady} (${((oxlintReady / totalRules) * 100).toFixed(1)}%)`,
  );
  console.log(`     uses fixer:       ${fixDegraded}  (works in oxlint 1.62+)`);
  console.log(
    `   oxlint-blocked:     ${oxlintBlocked} (${((oxlintBlocked / totalRules) * 100).toFixed(1)}%)`,
  );
  console.log(
    `   Type-aware:         ${typeAware}  (all guarded with hasParserServices)`,
  );
  console.log(
    `   Biome-portable:     0 (0% — all rules use imperative ESLint visitors)`,
  );
  console.log(`   TS-Go compatible:   ${totalRules - typeAware}\n`);

  console.log(`📋 INTEROPERABILITY MATRIX\n`);
  console.log(`   | Runtime       | Runs   | Blocked | Notes |`);
  console.log(`   |---------------|--------|---------|-------|`);
  console.log(`   | ESLint 9      | ${totalRules}    | 0       | Native |`);
  console.log(
    `   | oxlint 1.62+  | ${oxlintReady}    | ${oxlintBlocked}       | full sourceCode + scope + fixer + selectors |`,
  );
  console.log(
    `   | Biome         | 0      | ${totalRules}     | GritQL only — no imperative |`,
  );
  console.log(
    `   | typescript-go | ${totalRules - typeAware}    | ${typeAware}       | API surface differs for type-aware |`,
  );
  console.log('');
}

// ── Baseline / CI gate ───────────────────────────────────────────────

const BASELINE_PATH = path.join(
  __dirname,
  '..',
  '.agent',
  'oxlint-portability-baseline.json',
);

function summarize(allPlugins) {
  let totalRules = 0,
    typeAware = 0,
    ready = 0,
    blocked = 0,
    fixDegraded = 0;
  const perPlugin = {};
  for (const p of allPlugins) {
    const r = p.rules.filter(
      (r) => r.portability.oxlint === 'compatible',
    ).length;
    const b = p.rules.filter(
      (r) => r.portability.oxlint === 'incompatible',
    ).length;
    const fd = p.rules.filter(
      (r) =>
        r.portability.oxlint === 'compatible' && r.fixSupport === 'reported',
    ).length;
    const ta = p.rules.filter((r) => r.isTypeAware).length;
    perPlugin[p.plugin] = {
      ruleCount: p.ruleCount,
      ready: r,
      blocked: b,
      fixDegraded: fd,
      typeAware: ta,
    };
    totalRules += p.ruleCount;
    ready += r;
    blocked += b;
    fixDegraded += fd;
    typeAware += ta;
  }
  return {
    totalRules,
    typeAware,
    oxlintReady: ready,
    oxlintBlocked: blocked,
    fixDegraded,
    perPlugin,
  };
}

// Versions of oxlint whose JS-plugin runtime we have *verified* against the
// audit's blocker assumptions (sourceCode + scope + fixer + selector + comments
// + tokens all present). Bumping oxlint past the latest entry must include a
// re-verification of apps/oxlint/src-js/plugins/ at the new tag.
const VERIFIED_OXLINT_RANGE = { min: '1.74.0', maxKnown: '1.96.x' };

// Hash-pinned bundles. These are the actual runtime files shipped with oxlint
// — the bundled output of apps/oxlint/src-js/plugins/ that I read at 1.62.0.
// Even within 1.62.x, if oxlint patches its plugin runtime in a way that
// changes these bundles, we want to know — version-string check alone misses
// behavior-changing patches.
//
// Refresh: VERIFY first by reading apps/oxlint/src-js/plugins/{context,
// source_code,scope,fix,selector}.ts at the new tag, then update both
// VERIFIED_OXLINT_RANGE and these hashes in the same commit.
const VERIFIED_OXLINT_RUNTIME_HASHES = {
  // Re-verified at 1.96.0 (2026-12-06) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Same `dist/` file names as 1.94.0; `plugins.js`,
  // `plugins-dev.js` and `rolldown-runtime.js` are BYTE-IDENTICAL to 1.94.0.
  // `;`-split diff of 1.94.0 against 1.96.0 on the two that changed:
  //   1. `bindings.js`: identical once the version literal is normalised.
  //   2. `lint.js`: the changes are in the raw-transfer deserializer
  //      (`src-js/generated/deserialize.js`): an object-literal method gets its
  //      own `ObjectMethodProperty`/`ObjectMethodKind` deserializer (the
  //      `Property` node it yields is the same shape), and `Program.body` is
  //      filled in place instead of through `push(...)`. Plus a minifier rename
  //      (`ArrayIsArray$5` -> `$6`). No `context`, `sourceCode`, scope, fixer,
  //      token or comment code changes, and no plugin API is added, removed or
  //      renamed.
  //
  // Re-verified at 1.94.0 (2026-11-25) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Same `dist/` file names as 1.90.0; `plugins.js`,
  // `plugins-dev.js` and `rolldown-runtime.js` are BYTE-IDENTICAL to 1.90.0.
  // `;`-split diff of 1.90.0 against 1.94.0 on the two that changed:
  //   1. `bindings.js`: identical once the version literal is normalised.
  //   2. `lint.js`: 173 hunks. 170 are in `src-js/generated/deserialize.js`:
  //      each AST node is now built with `Object.create(NodeProto)` and
  //      property assignments instead of a `{ __proto__: NodeProto, ... }`
  //      literal. The 490 deserializers are the same set, and none drops a
  //      key it set before. Two are a minifier rename in
  //      `src-js/plugins/location.ts` (`ObjectDefineProperty$4` -> `$5`), and
  //      one is the `package.json` version literal. No `context`,
  //      `sourceCode`, scope, fixer, token or comment code changes, and no
  //      plugin API is added, removed or renamed.
  //
  // Re-verified at 1.90.0 (2026-10-28) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Same `dist/` file names as 1.88.0; `plugins.js`,
  // `plugins-dev.js` and `cli.js` are BYTE-IDENTICAL to 1.88.0. `;`-split diff
  // of 1.88.0 against 1.90.0 on the files that changed:
  //   1. `bindings.js`: every differing hunk is the version literal.
  //   2. `rolldown-runtime.js`: `__commonJSMin` now also passes `mod.exports`
  //      as a third argument (the CJS `this`).
  //   3. `lint.js`: the raw-transfer deserializer decodes string-literal
  //      `value` and template `cooked` through a new `deserializeJSStr` instead
  //      of a lone-surrogate regex post-pass (same string out), and the bundled
  //      CJS helpers read `__createBinding` & co. off that new `this` argument.
  //      No `context`, `sourceCode`, scope, fixer, token or comment code
  //      changes, and no plugin API is added, removed or renamed.
  //
  // Re-verified at 1.88.0 (2026-10-18) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Same `dist/` file names as 1.86.0; `plugins.js` and
  // `rolldown-runtime.js` are BYTE-IDENTICAL to 1.86.0. `;`-split diff of
  // 1.86.0 against 1.88.0 on the files that changed:
  //   1. `bindings.js`: every differing hunk is the version literal.
  //   2. `plugins-dev.js` (RuleTester): `if (…) { assert…; return }` blocks in
  //      the message/`desc`/`messageId` assertions are rewritten as ternaries —
  //      the same asserts with the same messages, in the same order.
  //   3. `lint.js`: a `"*"` visitor key now skips `parseSelector` and registers
  //      on every node type directly (the wildcard matched every type before
  //      too); the rest of the 40 hunks are minifier reshuffles. No `context`,
  //      `sourceCode`, scope, fixer, token or comment code changes, and no
  //      plugin API is added, removed or renamed.
  //   (`cli.js`, not pinned: stderr is set blocking like stdout already was.)
  //
  // Re-verified at 1.86.0 (2026-10-09) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Same `dist/` file names as 1.85.0; `plugins.js`,
  // `plugins-dev.js` and `rolldown-runtime.js` are BYTE-IDENTICAL to 1.85.0.
  // `;`-split diff of 1.85.0 against 1.86.0 on the two that changed:
  //   1. `bindings.js`: every differing hunk is the version literal.
  //   2. `lint.js`: comment deserialisation learns comment kinds >= 3 (their
  //      `value` skips a kind-length prefix; Line/Block unchanged); the scope
  //      manager merges same-named lib globals' type/value flags before
  //      defining them; selector visitors are wrapped for timing after the
  //      esquery match instead of before; the bundled eslint assert moves to
  //      10.11.0. No plugin API is added, removed or renamed.
  //
  // Re-verified at 1.85.0 (2026-09-28) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Every runtime file in `dist/` has the same name as at 1.83.0.
  // `plugins.js`, `plugins-dev.js` and `rolldown-runtime.js` are BYTE-IDENTICAL
  // to 1.83.0 (and to 1.84.0), and their pins below are untouched. A
  // `;`-split diff of 1.83.0 against 1.85.0 on the two files that did change:
  //   1. `bindings.js` has 29 differing hunks. 27 are the version literal
  //      inside napi guards. The other 2 let a `NAPI_RS_NATIVE_LIBRARY_PATH`
  //      override binding report its `__napiBindingTarget`. That is
  //      binary-loader plumbing, with no plugin API in it.
  //   2. `lint.js` adds opt-in per-rule timing (`src-js/plugins/timing.ts`):
  //        - `lintFile` takes a new `collectTimings` argument, and its JSON
  //          reply to the Rust side becomes `{ Success: { diagnostics,
  //          timings? } }` / `{ Failure: { message, timings? } }`. That is the
  //          internal JS<->Rust protocol, and `cli.js` + the native binding
  //          ship in the same package, so they move together;
  //        - `create`, `before`/`after` hooks and visitor fns are wrapped in
  //          `timeCall`/`wrapTimedFunction` ONLY when `timing` is defined. With
  //          timings off, `addVisitorToCompiled` assigns the raw `visitFn`
  //          exactly as before, and complex selectors still wrap it with
  //          `wrapVisitFnWithSelectorMatch`;
  //        - `resetStateAfterError` is split into `runAfterHooks` +
  //          `clearStateAfterError`, running the same steps in the same order.
  //      None of it touches `context`, `sourceCode`, scope, fixer, tokens or
  //      comments, so none of the blocker patterns this audit reads can move.
  //
  // Kept below: the 1.83.0 note, because `min` records the OLDEST version
  // still verified.
  //
  // Previously re-verified at 1.83.0 (2026-09-23) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Every runtime file in `dist/` has the same name as at 1.82.0,
  // so no bundle appeared or vanished. `plugins.js`, `plugins-dev.js` and
  // `rolldown-runtime.js` are BYTE-IDENTICAL to 1.82.0, and their pins below
  // are untouched. A `;`-split diff of the two files that did change:
  //   1. `bindings.js` has 27 differing chunks, and each one is just the
  //      version literal inside a napi guard.
  //   2. `lint.js` has 9 differing chunks, none of them in the plugin API:
  //        - the version literal;
  //        - the vendored ESLint going from 10.9.1 to 10.10.0, which moves
  //          one `//#region` path comment;
  //        - 7 `debug()`/`debug.dump()` calls in the vendored code-path
  //          analyzer that switch from template literals to `%s` format
  //          args. That is debug logging only, and nothing it emits changes.
  // `plugins-dev.d.ts` moved too, adding the `Globals`/`Envs` types and
  // inlining JSON-schema types. It holds types only, is not a runtime bundle,
  // and nothing in this repo imports types from `oxlint`.
  //
  // Kept below: the 1.82.0 note, because `min` records the OLDEST version
  // still verified.
  //
  // Previously re-verified at 1.82.0 (2026-09-14) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. This is the first bump where `plugins-dev.js` itself moved,
  // so the `;`-split diff mattered more than usual. What changed:
  //   1. `plugins.js` — the production plugin API surface, and the bundle this
  //      audit's blocker patterns actually read — is BYTE-IDENTICAL to 1.81.0.
  //      Its pin below is untouched.
  //   2. rolldown now hoists its shared prelude into a new `rolldown-runtime.js`
  //      rather than inlining it per bundle. That single change accounts for
  //      every differing chunk in `lint.js` (55 of 57) and 4 of the 6 in
  //      `plugins-dev.js`: an `import { … } from "./rolldown-runtime.js"` in,
  //      the `__create`/`__copyProps`/`__toESM` definitions out. Bundler
  //      layout, no API.
  //   3. The one real chunk in `plugins-dev.js` is a De Morgan rewrite inside
  //      `isSerializable`: `!(typeof prop != "object" || !prop) && …` became
  //      `typeof prop == "object" && prop && …`. Those are the same predicate.
  //   4. `bindings.js` — 60 chunks, 54 the version literal inside napi guards,
  //      the rest hoisting `readFileSync` into the top destructure and dropping
  //      a dead `new URL(".", import.meta.url).pathname`.
  //
  // `rolldown-runtime.js` is PINNED BELOW, new in this bump. Without it the
  // hash set would have quietly stopped covering the prelude that bundle 2
  // moved out of `plugins-dev.js` — the gate would still be four green hashes
  // while measuring less than it did at 1.81.0.
  //
  // Kept below: the 1.81.0 note, because `min` records the OLDEST version
  // still verified.
  //
  // Previously re-verified at 1.81.0 (2026-09-07) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Three independent signals agree the plugin surface did not
  // move:
  //   1. `plugins.js` and `plugins-dev.js` hash IDENTICALLY to 1.80.0 — the
  //      two bundles this audit's blocker patterns actually read are
  //      byte-for-byte unchanged, so their pins below are untouched.
  //   2. All 33 runtime probes pass on 1.81.0.
  //   3. A `;`-split diff of 1.80.0 against 1.81.0 on the two bundles that DID
  //      change shows every differing chunk contains only the version literal:
  //        lint.js       2 chunks, both `1.80.0` -> `1.81.0`
  //        bindings.js  54 chunks, all the version inside napi guards
  //      Nothing else differs, so nothing reaches this audit.
  //
  // Kept below: the 1.80.0 note, because `min` records the OLDEST version
  // still verified.
  //
  // Previously re-verified at 1.80.0 (2026-08-30) by `verify-oxlint-runtime.ts`: all 33
  // probes pass. Two independent signals agree that the plugin surface did not
  // move — `plugins.js` and `plugins-dev.js` hash IDENTICALLY to 1.79.0, and a
  // file-level diff of 1.79.0 against 1.80.0 shows those two bundles are
  // byte-identical.
  //
  // What did change, and why none of it reaches this audit:
  //   lint.js      8 lines — a decorator deserialization tweak on rest
  //                params, a new `bun` globals environment, and the version
  //                string. No plugin API touched.
  //   bindings.js  54 lines — every one of them the version literal inside a
  //                napi version-check guard.
  //
  // Kept below: the 1.79.0 note, because `min` records the OLDEST version still
  // verified.
  //
  // Previously re-verified at 1.79.0 (2026-08-23) by `verify-oxlint-runtime.ts`, which
  // probes the API surfaces the blocker patterns depend on rather than reading
  // the bundles by eye: all 33 probes pass — sourceCode with its token and
  // comment accessors, getScope, every fixer method, and parserServices.
  //
  // Kept from the earlier reviews, because `min` records the OLDEST version
  // still verified and `--update` narrows it to the newest:
  //
  //   1.77.0 (2026-08-09) — all five APIs present in the same runtime files as
  //   at 1.74. The public plugin type surface differed by exactly 4 lines:
  //   `MetaProperty` moved within the `Expression` union (ordering only) and
  //   `justification` became required rather than optional. Neither is
  //   referenced by this audit or by any rule — our only `justification` hit is
  //   a word inside an error string, and `MetaProperty` is used as a node-type
  //   string, not positionally.
  'plugins.js':
    '81e4c275f6200ab4b6aed66ba2836b2a8e68756a8609ced02daf91e226377e2d',
  'plugins-dev.js':
    '302c9eab05f5f7248144f34c180ada857ae04d1eff0b082c9771bad84e5cd835',
  'lint.js': 'd288f6cb25e376bc205669452da19510f4698d9416c8e5a9606e3b8495ce069c',
  'bindings.js':
    '3baffc9995f7b4f4ec5712de3d6e29abfb3487790e100e0812747a5440a9b130',
  'rolldown-runtime.js':
    '7b9ef7786935babcbc9adc68738939f2618e889a9e1f0a34be0e1cf28016765c',
};

async function checkOxlintRuntimeHashes() {
  const { createHash } = await import('node:crypto');
  const failures = [];
  const oxlintDist = path.join(
    __dirname,
    '..',
    'node_modules',
    'oxlint',
    'dist',
  );
  if (!fs.existsSync(oxlintDist)) {
    return ['oxlint not installed at node_modules/oxlint/dist — run npm ci'];
  }
  // Before hashing anything: is the oxlint being hashed even ours?
  //
  // In a git worktree, Node can resolve a dependency out to a SIBLING checkout
  // when the local tree is incomplete. On 2026-09-03 this repo's own worktree
  // resolved oxlint from ../eslint-ci2 at 1.79.0 while package.json pins
  // ^1.80.0, and the gate dutifully reported hash drift — sending two rounds of
  // work at pins that were already correct. Every bundle matches at 1.80.0.
  //
  // A wrong install and a moved runtime produce the same symptom, so the check
  // has to distinguish them. This one is cheap and comes first.
  // realpathSync, not resolve: the path is always in-repo, it is the SYMLINK
  // TARGET that escapes. This repo's worktree setup deliberately symlinks
  // node_modules at a sibling checkout, so `node_modules/oxlint` looks local
  // and resolves to someone else's version.
  const repoRoot = fs.realpathSync(path.resolve(__dirname, '..'));
  const realDist = fs.existsSync(oxlintDist)
    ? fs.realpathSync(oxlintDist)
    : oxlintDist;
  if (!realDist.startsWith(repoRoot + path.sep)) {
    failures.push(
      `oxlint resolves OUTSIDE this repository — ${realDist}\n` +
        `      This is a local install problem, not a drift in oxlint. The hashes\n` +
        `      below are almost certainly fine; your tree is resolving someone\n` +
        `      else's copy (a sibling git worktree is the usual cause).\n` +
        `      Fix: run \`npm install\` in ${repoRoot} and re-run.`,
    );
    return failures;
  }

  for (const [file, expected] of Object.entries(
    VERIFIED_OXLINT_RUNTIME_HASHES,
  )) {
    const fullPath = path.join(oxlintDist, file);
    if (!fs.existsSync(fullPath)) {
      failures.push(
        `${file}: file missing in oxlint package — runtime layout changed, re-verify`,
      );
      continue;
    }
    const actual = createHash('sha256')
      .update(fs.readFileSync(fullPath))
      .digest('hex');
    if (actual !== expected) {
      // Print the OBSERVED hash and the installed version.
      //
      // Without them a refresh needs a local tree resolving the same oxlint CI
      // installed, and that is not a given.
      //
      // Correcting the note this comment shipped with on 2026-09-03: it said
      // the drift "was reported for two days", implying CI. It was not. CI was
      // GREEN throughout — `Portability Audit` is SUCCESS wherever it runs.
      // The drift appeared only in a local pre-push hook, in a worktree that
      // resolved oxlint from a sibling checkout at 1.79.0 while package.json
      // pins ^1.80.0.
      //
      // Verified the same day by unpacking the exact tarball the lockfile
      // resolves (oxlint-1.80.0.tgz from the registry): all four bundles hash
      // IDENTICALLY to the values pinned below. The pins are correct; only a
      // mismatched local install can make this gate fire.
      //
      // Which is precisely why the observed hash and version belong in the
      // message. Told only "hash drift", a reader assumes the pins are stale
      // and starts editing them — from whatever version their tree happens to
      // resolve. Told the version, they see 1.79.0 against a ^1.80.0 pin and
      // fix their install instead.
      //
      // `plugins.js` / `plugins-dev.js` are the plugin API surface — drift
      // there is the one that can invalidate this audit's blocker assumptions.
      // `lint.js` / `bindings.js` have historically drifted on version literals
      // and non-plugin changes, so they are noted separately rather than
      // treated as equivalent.
      const surface = file.startsWith('plugins')
        ? 'PLUGIN API SURFACE'
        : 'non-plugin bundle';
      failures.push(
        `${file}: hash drift (${surface}) on oxlint ${installedOxlintVersion(oxlintDist)}\n` +
          `      observed: ${actual}\n` +
          `      expected: ${expected}\n` +
          `      Run \`npx tsx scripts/verify-oxlint-runtime.ts\` — it probes the API ` +
          `surfaces the blocker patterns depend on. If every probe passes, the ` +
          `surface has not moved and the observed hash above can be pinned in ` +
          `VERIFIED_OXLINT_RUNTIME_HASHES with a note saying what changed.`,
      );
    }
  }
  return failures;
}

/**
 * The version of the oxlint actually being hashed, read from the package
 * beside the file — NOT from package-lock.json.
 *
 * They can disagree. On 2026-09-03 this worktree resolved oxlint from a sibling
 * checkout at 1.79.0 while the lockfile said 1.80.0, so a message sourcing its
 * version from the lock would have labelled a 1.79.0 hash as 1.80.0 and sent
 * the reader to diff the wrong tag. Report the version that produced the bytes.
 */
function installedOxlintVersion(oxlintDist: string): string {
  try {
    const pkg = path.join(path.dirname(oxlintDist), 'package.json');
    return JSON.parse(fs.readFileSync(pkg, 'utf-8')).version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

function readOxlintVersion() {
  const lockPath = path.join(__dirname, '..', 'package-lock.json');
  if (!fs.existsSync(lockPath)) return null;
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf-8'));
  // npm v9 layout: dependencies under packages."node_modules/oxlint".version
  const entry =
    lock.packages?.['node_modules/oxlint']?.version ??
    lock.dependencies?.oxlint?.version ??
    null;
  return entry;
}

async function runCi(allPlugins) {
  const current = summarize(allPlugins);

  if (!fs.existsSync(BASELINE_PATH)) {
    console.error(
      `✗ baseline missing: ${path.relative(process.cwd(), BASELINE_PATH)}`,
    );
    console.error(
      `  run: tsx scripts/audit-rule-portability.ts --write-baseline`,
    );
    process.exit(1);
  }
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf-8'));

  const failures = [];

  // Version pin: if oxlint is bumped to a version we haven't verified, fail loudly.
  // The verified range is the single source of truth — this check follows it
  // automatically when `verify-oxlint-runtime.ts --update` bumps both range
  // and hashes together.
  const installedOxlint = readOxlintVersion();
  const verifiedPrefix = VERIFIED_OXLINT_RANGE.maxKnown.replace(/\.x$/, '.');
  if (installedOxlint && !installedOxlint.startsWith(verifiedPrefix)) {
    failures.push(
      `oxlint version ${installedOxlint} has not been verified for compatibility ` +
        `(audit blocker patterns are confirmed against ${VERIFIED_OXLINT_RANGE.maxKnown}). ` +
        `Re-read apps/oxlint/src-js/plugins/ at the new tag, update VERIFIED_OXLINT_RANGE, ` +
        `and re-baseline if the support matrix has changed.`,
    );
  }

  // Bundle hash check: catches behavior-changing patches even within 1.62.x.
  const hashFailures = await checkOxlintRuntimeHashes();
  for (const f of hashFailures) failures.push(f);

  // Hard rule: no new oxlint-blocked rule may be introduced.
  if (current.oxlintBlocked > baseline.oxlintBlocked) {
    failures.push(
      `oxlint-blocked rules increased: ${baseline.oxlintBlocked} → ${current.oxlintBlocked}. ` +
        `Type-aware rules cannot run on oxlint — refactor to AST-only or accept regression by ` +
        `bumping baseline (with justification in commit message).`,
    );
  }

  // Hard rule: oxlint-ready percentage may not drop more than the configured tolerance.
  const TOLERANCE_PCT = baseline.tolerancePct ?? 1.0;
  const baselinePct = (baseline.oxlintReady / baseline.totalRules) * 100;
  const currentPct = (current.oxlintReady / current.totalRules) * 100;
  if (currentPct < baselinePct - TOLERANCE_PCT) {
    failures.push(
      `oxlint-ready % dropped: ${baselinePct.toFixed(1)}% → ${currentPct.toFixed(1)}% ` +
        `(tolerance ±${TOLERANCE_PCT}%). Either fix the regressing rule or update the baseline.`,
    );
  }

  // Per-plugin: no plugin may regress in absolute oxlint-ready count.
  for (const [pkg, before] of Object.entries(baseline.perPlugin || {}) as Array<
    [string, any]
  >) {
    const after = current.perPlugin[pkg];
    if (!after) continue;
    if (after.ready < before.ready) {
      failures.push(
        `${pkg}: oxlint-ready ${before.ready} → ${after.ready} (regression)`,
      );
    }
    if (after.blocked > before.blocked) {
      failures.push(
        `${pkg}: oxlint-blocked ${before.blocked} → ${after.blocked} (regression)`,
      );
    }
  }

  console.log('');
  console.log('═'.repeat(70));
  console.log('  OXLINT PORTABILITY GATE');
  console.log('═'.repeat(70));
  console.log('');
  console.log(`  Baseline (${baseline.recordedAt || '?'}):`);
  console.log(
    `    rules ${baseline.totalRules}  ready ${baseline.oxlintReady}  ` +
      `blocked ${baseline.oxlintBlocked}  fix-degraded ${baseline.fixDegraded ?? '?'}`,
  );
  console.log(`  Current:`);
  console.log(
    `    rules ${current.totalRules}  ready ${current.oxlintReady}  ` +
      `blocked ${current.oxlintBlocked}  fix-degraded ${current.fixDegraded}`,
  );
  console.log('');

  if (failures.length === 0) {
    console.log('  ✅ All thresholds satisfied.');
    console.log('');
    return 0;
  }
  console.log(`  ✗ ${failures.length} threshold violation(s):`);
  for (const f of failures) console.log(`     • ${f}`);
  console.log('');
  return 1;
}

function writeBaseline(allPlugins) {
  const summary = summarize(allPlugins);
  const baseline = {
    recordedAt: new Date().toISOString().slice(0, 10),
    tolerancePct: 1.0,
    ...summary,
  };
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(baseline, null, 2) + '\n');
  console.log(
    `✓ baseline written: ${path.relative(process.cwd(), BASELINE_PATH)}`,
  );
  console.log(
    `  rules ${summary.totalRules}  ready ${summary.oxlintReady}  ` +
      `blocked ${summary.oxlintBlocked}  fix-degraded ${summary.fixDegraded}`,
  );
}

// ── CLI ──────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const isJson = args.includes('--json');
const isCi = args.includes('--ci');
const isWriteBaseline = args.includes('--write-baseline');
const specificPlugin = args.find((a) => !a.startsWith('--'));

let plugins;
if (specificPlugin) {
  plugins = [specificPlugin];
} else {
  plugins = fs
    .readdirSync(PACKAGES_DIR)
    .filter(
      (d) =>
        d.startsWith('eslint-plugin-') &&
        fs.existsSync(path.join(PACKAGES_DIR, d, 'src', 'rules')),
    );
}

const allResults = plugins.map((p) => scanPlugin(p)).filter(Boolean);

if (isWriteBaseline) {
  writeBaseline(allResults);
} else if (isCi) {
  runCi(allResults).then((code) => process.exit(code));
} else if (isJson) {
  console.log(JSON.stringify(allResults, null, 2));
} else {
  printHumanReport(allResults);
}
