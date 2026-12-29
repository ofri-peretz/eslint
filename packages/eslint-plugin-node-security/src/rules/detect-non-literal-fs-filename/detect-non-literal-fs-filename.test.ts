/**
 * Comprehensive tests for detect-non-literal-fs-filename rule
 * Security: CWE-22 (Path Traversal)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { detectNonLiteralFsFilename } from './index';

// Configure RuleTester for Vitest
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

// Use Flat Config format (ESLint 9+)
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('detect-non-literal-fs-filename', () => {
  describe('Valid Code', () => {
    ruleTester.run('valid - safe fs operations', detectNonLiteralFsFilename, {
      valid: [
        // Literal file paths
        {
          name: 'a literal path inside the project',
          code: 'fs.readFile("/path/to/file.txt", callback);',
        },
        {
          name: 'a literal relative path to write is not user input',
          code: 'fs.writeFile("./config.json", data, callback);',
        },
        {
          name: 'a build-time constant path is not user input',
          code: 'fs.stat("/var/log/app.log", callback);',
        },
        {
          name: 'a literal directory to list is not user input',
          code: 'fs.readdir("./src", callback);',
        },
        // Note: Template literals without expressions may still trigger the rule
        // Only pure string literals are safe
        // Not fs methods
        {
          name: 'a readFile on a receiver that is not fs is not an fs call',
          code: 'myFunction.readFile(filename);',
        },
        {
          name: 'a readFile method on an arbitrary object is not an fs call',
          code: 'obj.readFile(userPath);',
        },
        // Guard clause validation - path validated with startsWith() before use
        {
          name: 'a basename joined under a fixed folder and checked with startsWith is confined',
          code: `
            const SAFE_DIR = path.resolve(__dirname, 'uploads');
            function safeReadFile(userFilename) {
              const safeName = path.basename(userFilename);
              const safePath = path.join(SAFE_DIR, safeName);
              if (!safePath.startsWith(SAFE_DIR)) {
                throw new Error('Invalid path');
              }
              return fs.readFileSync(safePath);
            }
          `,
        },
        // Static path construction with path.join(__dirname, ...literals)
        {
          name: 'a path joined from __dirname and literals only is not steerable',
          code: `fs.readFileSync(path.join(__dirname, 'data', 'users.json'));`,
        },
      ],
      invalid: [],
    });
  });

  // A path assembled entirely from literals, `__dirname` and `const` bindings
  // of the same cannot be steered by an attacker. The safe-construction check
  // already knew this shape but only ever saw the DIRECT argument — one hop
  // through a `const` was enough to lose it, which is why every build script,
  // rollup config and gulpfile in the corpus reported.
  describe('Valid Code - paths fixed at build time', () => {
    ruleTester.run(
      'valid - build-time constant paths',
      detectNonLiteralFsFilename,
      {
        valid: [
          // The okta/okta-auth-js build.js shape, minus the `..` segments — the
          // rule's pre-existing doctrine treats ANY hardcoded `..` as traversal
          // (see the invalid cases below), so `path.resolve(__dirname, '../..')`
          // still reports. That is a separate, older judgement call about
          // relative navigation; this change is only about not losing the
          // safe-construction verdict across a `const` hop.
          "const BUILD_DIR = path.resolve(__dirname, 'build');\nfs.readFileSync(`${BUILD_DIR}/package.json`);",
          {
            name: 'a const joined from __dirname and a literal is a build-time path',
            code: "const OUT = path.join(__dirname, 'dist');\nfs.writeFileSync(OUT, data);",
          },
          // A const chain, not just one hop.
          "const ROOT = path.resolve(__dirname, '..');\nconst SRC = path.join(ROOT, 'src');\nfs.readFileSync(SRC);",
          // process.cwd() is where the build was launched, not user input.
          "const HERE = process.cwd();\nfs.readFileSync(path.join(HERE, 'package.json'));",
          'fs.readFileSync(__filename);',
          // String concatenation of constants is the same thing spelled longhand.
          "const DIR = path.join(__dirname, 'data');\nfs.readFileSync(DIR + '/config.json');",
        ],
        invalid: [
          // A request surface named at RUNTIME is no weaker than an unknown
          // variable: the path is still non-literal, so this still reports —
          // just without the request-evidence upgrade.
          {
            name: 'a request surface named at RUNTIME is no weaker than an unknown variable:',
            code: 'fs.readFileSync(req[surface].p);',
            errors: 1,
          },
          {
            name: 'a request surface named at RUNTIME is no weaker than an unknown variable:',
            code: 'fs.readFileSync(req[surface]);',
            errors: 1,
          },
          // The binding resolves, but the only surface read on it is keyed at
          // runtime — so there is no request EVIDENCE, only a non-literal path.
          {
            name: 'the binding resolves, but the only surface read on it is keyed at runtime',
            code: 'function h(req) { fs.readFileSync(req[surface]); }',
            errors: 1,
          },
          // Constant does NOT mean harmless: this one is fixed at build time and
          // is still a traversal. "Not attacker-steerable" and "safe" are
          // different claims.
          {
            name: 'a constant path that climbs out of the project with ../..',
            options: [{ reportUnresolvedPaths: true }],
            code: "const ESCAPE = path.join(__dirname, '../../etc/passwd');\nfs.readFileSync(ESCAPE);",
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            name: 'dot-dot segments after a fixed root still climb out of it',
            options: [{ reportUnresolvedPaths: true }],
            code: "const DIR = path.join(__dirname, 'x');\nfs.readFileSync(`${DIR}/../../../etc/passwd`);",
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          // `let` can be reassigned between the binding and the call, so proving
          // its initializer constant proves nothing about the value read.
          {
            name: 'reports a reassigned let path because its constant initializer no longer describes the value read',
            options: [{ reportUnresolvedPaths: true }],
            code: "let DIR = path.join(__dirname, 'data');\nDIR = req.query.dir;\nfs.readFileSync(DIR);",
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          // A const bound to a call we cannot see through is not constant.
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'const P = getPath(name);\nfs.readFileSync(P);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          // Mutually-referential consts must terminate, not hang.
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'const A = B;\nconst B = A;\nfs.readFileSync(A);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );
  });

  // A `const` path binding is resolved through ESLint's scope analysis, not by
  // its bare NAME.
  //
  // Found by a sweep of the burgee corpus. No burgee line flips today — what is
  // live there is the PRECONDITION: `packages/compat-oracle/src/run.ts` declares
  // `const dir` five separate times (lines 536, 600, 636, 671, 779 — line 671 is
  // `const dir = process.env['COMPAT_TAP_DIR'];`) and uses it for `mkdirSync(dir)`
  // (673), `writeFileSync(join(dir, …))` (674) and `existsSync(dir)` (782). One
  // file, one name, five unrelated bindings, four of them in different scopes
  // from the fs call that reads them. A name-keyed binding table cannot tell
  // those apart, and both directions below follow from that alone.
  //
  // The mechanism: `constBindings` was a `Map<string, Node>` keyed by the bare
  // identifier name and written from every `VariableDeclarator`, so the LAST
  // `const p` in the file decided what `p` meant at every fs call in the file.
  // That erases a real finding (a safe binding declared below it) and invents
  // one (a tainted binding declared below a safe call) with the same line of
  // code. README doctrine: "evidence, not names … resolved through the AST and
  // ESLint's own scope analysis", and "a false positive is a bug".
  describe('Scope-correct const path bindings', () => {
    ruleTester.run(
      'const bindings resolve through scope, not by name',
      detectNonLiteralFsFilename,
      {
        valid: [
          // REGRESSION, burgee packages/compat-oracle/src/facts.ts. A for-of /
          // for-in head is a `const` declarator whose `init` is null, and the
          // loop variable is then used as an fs path. Resolving the binding
          // through the scope manager reaches that declarator, so asserting
          // `init` non-null handed `null` down the taint walker, which crashed
          // on `node.type` and aborted the whole lint run rather than reporting
          // anything. The for-of case is the one that crashed and is the
          // fail-first witness; the for-in case passes in both directions and is
          // kept as a CONTROL, so the sibling loop head cannot regress silently.
          {
            name: 'a for-of const loop variable used as an fs path does not crash the rule',
            code: [
              "import { readFileSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'export function readAll(names: readonly string[]) {',
              '  const out: string[] = [];',
              '  for (const name of names) {',
              "    out.push(readFileSync(join('/etc/app', name), 'utf8'));",
              '  }',
              '  return out;',
              '}',
            ].join('\n'),
          },
          {
            name: 'a for-in const key used as an fs path does not crash the rule',
            code: [
              "import { existsSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'export function present(table: Record<string, unknown>) {',
              '  const found: string[] = [];',
              '  for (const key in table) {',
              "    if (existsSync(join('/etc/app', key))) found.push(key);",
              '  }',
              '  return found;',
              '}',
            ].join('\n'),
          },
          // FALSE POSITIVE. Every part of the reported path is a literal. The
          // only reason it reported is the unrelated `p` in the function below,
          // which never touches fs at all.
          {
            name: 'a literal-only path is not a finding because a later, differently-scoped const of the same name is tainted',
            code: [
              "import { readFileSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'export function safe() {',
              "  const p = join('/etc/app', 'settings.json');",
              "  return readFileSync(p, 'utf8');",
              '}',
              'export function fromArgv() {',
              "  const p = join('/srv/data', process.argv[2]);",
              '  return p;',
              '}',
            ].join('\n'),
          },
          // CONTROL. The same claim with the shadowing the other way round: an
          // inner `const p` must win over a top-level one of the same name. This
          // one passes in BOTH directions — the inner declaration is also the
          // last one the name-keyed table saw — which is exactly what makes it a
          // control: it pins that the scope-chain lookup did not break the case
          // the old keying got right by accident.
          {
            name: 'an inner const shadows a top-level const of the same name',
            code: [
              "import { readFileSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'const p = process.argv[2];',
              'export function safe() {',
              "  const p = join('/etc/app', 'settings.json');",
              "  return readFileSync(p, 'utf8');",
              '}',
            ].join('\n'),
          },
          // CONTROL, also green in both directions. A destructured `const` binds
          // a pattern, not a single initializer, so there is no one-hop value to
          // read — the same restriction the name-keyed table had, kept. It is
          // here because the scope manager DOES resolve `dir` to a definition,
          // where the old write site never recorded one, so the restriction now
          // has to be stated explicitly instead of falling out of the keying.
          {
            name: 'a destructured const has no single initializer to resolve one hop back',
            code: [
              "import { readFileSync } from 'node:fs';",
              'const { dir } = config;',
              "readFileSync(dir, 'utf8');",
            ].join('\n'),
          },
        ],
        invalid: [
          // FALSE NEGATIVE, strongest shape: the unrelated binding is a plain
          // literal at TOP LEVEL, below the call, in a statement that touches no
          // fs method. It silenced the genuine traversal above it outright.
          {
            name: 'a genuine traversal is still reported when an unrelated top-level const of the same name is declared below it',
            code: [
              "import { readFileSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'export function load() {',
              "  const p = join('/srv/data', process.argv[2]);",
              "  return readFileSync(p, 'utf8');",
              '}',
              "const p = 'plain-literal';",
              'export const fallback = p;',
            ].join('\n'),
            errors: [{ messageId: 'fsPathTraversal', line: 5 }],
          },
          // FALSE NEGATIVE + FALSE POSITIVE in one file: two functions, same
          // binding name, one tainted and one literal. Name-keyed, BOTH verdicts
          // came from the second function, so both calls went quiet.
          {
            name: 'two same-named const bindings in sibling scopes are judged separately: the tainted one reports and the literal one does not',
            code: [
              "import { readFileSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'export function fromArgv() {',
              "  const target = join('/srv/data', process.argv[2]);",
              "  return readFileSync(target, 'utf8');",
              '}',
              'export function fromLiteral() {',
              "  const target = join('/etc/app', 'settings.json');",
              "  return readFileSync(target, 'utf8');",
              '}',
            ].join('\n'),
            errors: [{ messageId: 'fsPathTraversal', line: 5 }],
          },
          // The FP snippet exactly as reproduced, with its genuine finding left
          // in: one report, on the argv line only.
          {
            name: 'the literal call and the tainted call in the same file get their own verdicts',
            code: [
              "import { readFileSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'export function safe() {',
              "  const p = join('/etc/app', 'settings.json');",
              "  return readFileSync(p, 'utf8');",
              '}',
              'export function fromArgv() {',
              "  const p = join('/srv/data', process.argv[2]);",
              "  return readFileSync(p, 'utf8');",
              '}',
            ].join('\n'),
            errors: [{ messageId: 'fsPathTraversal', line: 9 }],
          },
          // Order is not a security property: swapping the two functions must
          // not change either verdict.
          {
            name: 'swapping the two functions leaves the same single finding',
            code: [
              "import { readFileSync } from 'node:fs';",
              "import { join } from 'node:path';",
              'export function fromArgv() {',
              "  const p = join('/srv/data', process.argv[2]);",
              "  return readFileSync(p, 'utf8');",
              '}',
              'export function safe() {',
              "  const p = join('/etc/app', 'settings.json');",
              "  return readFileSync(p, 'utf8');",
              '}',
            ].join('\n'),
            errors: [{ messageId: 'fsPathTraversal', line: 5 }],
          },
        ],
      },
    );
  });

  // The validation escapes only matter once a path is TAINTED — an untainted
  // path is already silent, so these must be written with a real source to
  // exercise them at all.
  describe('Valid Code - tainted but validated', () => {
    ruleTester.run('validated taint', detectNonLiteralFsFilename, {
      valid: [
        'const p = process.argv[2];\nif (ALLOWED.includes(p)) { fs.readFile(p); }',
        'const p = process.argv[2];\nif (/^[a-z]+$/.test(p)) { fs.readFile(p); }',
        // A request value used whole DOES report (arbitrary file read), so only
        // the guard can silence this. `process.env` here would be silent with
        // or without the guard, and test nothing.
        {
          name: 'separator-anchored startsWith guard silences a whole request value',
          code: "const p = req.query.f;\nif (p.startsWith('/safe/')) { fs.readFile(p); }",
        },
      ],
      invalid: [
        // CONTROL for the case above: `'/safebad'.startsWith('/safe')` is true.
        {
          name: 'unanchored startsWith guard does not silence a whole request value',
          code: "const p = req.query.f;\nif (p.startsWith('/safe')) { fs.readFile(p); }",
          errors: [{ messageId: 'fsPathTraversal' }],
        },
        // The same taint without the guard, COMPOSED into a path: `p` extends
        // a base directory the code chose, which is what traversal means.
        {
          name: 'a command-line argument joined onto a base directory is traversal',
          code: "const p = process.argv[2];\nfs.readFile(path.join('/uploads', p));",
          errors: [{ messageId: 'fsPathTraversal' }],
        },
      ],
    });

    // ── FP lock: taint used WHOLE is not traversal ────────────────────────
    //
    // Corpus: twilio/twilio-node `src/base/RequestClient.ts:128`
    //   agentOpts.ca = fs.readFileSync(process.env.TWILIO_CA_BUNDLE);
    //
    // Reported at HIGH as path traversal. There is no base directory to escape
    // and nothing to append to: whoever sets the variable names a file
    // outright, which is a capability they already have over the process.
    //
    // Fails on the old predicate, which was `if (readsTaintSource(pathNode))
    // return true` with no composition test — every one of these was a report.
    ruleTester.run(
      'whole taint value is not traversal',
      detectNonLiteralFsFilename,
      {
        valid: [
          {
            name: 'whole process.env value is not traversal (twilio-node corpus line)',
            code: 'fs.readFileSync(process.env.TWILIO_CA_BUNDLE);',
          },
          {
            name: 'whole process.env value through a const binding is not traversal',
            code: 'const ca = process.env.TWILIO_CA_BUNDLE;\nfs.readFileSync(ca);',
          },
          {
            name: 'whole process.argv value is not traversal',
            code: 'const p = process.argv[2];\nfs.readFile(p);',
          },
          {
            name: 'path.resolve of one whole process.env value adds no part',
            code: 'fs.readFileSync(path.resolve(process.env.CONFIG));',
          },
        ],
        invalid: [
          // A prefix the value can walk out of — still a finding.
          {
            name: 'process.env appended to a fixed prefix reports',
            code: "fs.readFileSync('/etc/app/' + process.env.NAME);",
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            name: 'process.env in a template after a base reports',
            code: 'fs.readFileSync(`${BASE}/${process.env.NAME}`);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          // Corpus: Shopify/cli `bin/update-bugsnag.js:36` — a two-part join
          // whose tail comes off argv. This one must keep reporting.
          {
            code:
              "const sourceDirectory = path.join(__dirname, '..', 'packages', process.argv[2]);\n" +
              'fs.cpSync(sourceDirectory, dest, {recursive: true});',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );

    // `reportWholeProcessValues` turns the suppression above off. Measured
    // 2026-10-25: eslint-plugin-security@4.2.0 reports
    // `fs.readFileSync(process.argv[2])` and we did not, so a drop-in for that
    // plugin lost a finding on the swap. Default stays off (valid cases above).
    ruleTester.run(
      'reportWholeProcessValues reports a whole process value',
      detectNonLiteralFsFilename,
      {
        valid: [
          {
            name: 'default: whole process.argv path stays quiet (option off)',
            code: 'const fs = require("fs"); fs.readFileSync(process.argv[2]);',
          },
          {
            name: 'option on: a plain literal path is still quiet',
            code: "fs.readFileSync('config.json');",
            options: [{ reportWholeProcessValues: true }],
          },
        ],
        invalid: [
          {
            name: 'option on: whole process.argv path reports (eslint-plugin-security repro)',
            code: 'const fs = require("fs"); fs.readFileSync(process.argv[2]);',
            options: [{ reportWholeProcessValues: true }],
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            name: 'option on: whole process.env path reports',
            code: 'fs.readFileSync(process.env.TWILIO_CA_BUNDLE);',
            options: [{ reportWholeProcessValues: true }],
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            name: 'option on: process.argv through a const binding reports',
            code: 'const p = process.argv[2];\nfs.readFile(p);',
            options: [{ reportWholeProcessValues: true }],
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            name: 'option on: path.resolve of one process.env value reports',
            code: 'fs.readFileSync(path.resolve(process.env.CONFIG));',
            options: [{ reportWholeProcessValues: true }],
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            name: 'option on: process.env base with literal segments reports',
            code: "fs.readFileSync(path.join(process.env.HOME, '.terraform.d', 'credentials.tfrc.json'));",
            options: [{ reportWholeProcessValues: true }],
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );

    // After the inversion a literal path can only report via traversal, so
    // `allowLiterals` now gates exactly that — without this its only use site
    // was gone and the option silently did nothing.
    ruleTester.run(
      'allowLiterals gates hardcoded traversal',
      detectNonLiteralFsFilename,
      {
        valid: [
          {
            name: 'a literal path is accepted when allowLiterals is on',
            code: "fs.readFile('../../etc/passwd');",
            options: [{ allowLiterals: true }],
          },
        ],
        invalid: [
          {
            code: "fs.readFile('../../etc/passwd');",
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );
  });

  describe('Invalid Code - readFile', () => {
    ruleTester.run(
      'invalid - dynamic filename in readFile',
      detectNonLiteralFsFilename,
      {
        valid: [],
        invalid: [
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.readFile(userPath, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.readFile(`./uploads/${filename}`, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.readFileSync(userInput, "utf8");',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: `
            const filePath = getUserInput();
            fs.readFile(filePath, callback);
          `,
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );
  });

  describe('Invalid Code - writeFile', () => {
    ruleTester.run(
      'invalid - dynamic filename in writeFile',
      detectNonLiteralFsFilename,
      {
        valid: [],
        invalid: [
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.writeFile(userPath, data, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.writeFileSync(`./output/${filename}`, data);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.writeFile(config.outputPath, data, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );
  });

  describe('Invalid Code - stat', () => {
    ruleTester.run(
      'invalid - dynamic filename in stat',
      detectNonLiteralFsFilename,
      {
        valid: [],
        invalid: [
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.stat(userPath, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.statSync(`./files/${filename}`);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );
  });

  describe('Invalid Code - readdir', () => {
    ruleTester.run(
      'invalid - dynamic directory in readdir',
      detectNonLiteralFsFilename,
      {
        valid: [],
        invalid: [
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.readdir(userDir, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.readdirSync(`./directories/${dirName}`);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );
  });

  describe('Suggestions', () => {
    ruleTester.run('suggestions for fixes', detectNonLiteralFsFilename, {
      valid: [],
      invalid: [
        {
          options: [{ reportUnresolvedPaths: true }],
          code: 'fs.readFile(userPath, callback);',
          errors: [
            {
              messageId: 'fsPathTraversal',
              // Note: Rule may not provide suggestions in all cases
            },
          ],
        },
      ],
    });
  });

  describe('Edge Cases', () => {
    ruleTester.run('edge cases', detectNonLiteralFsFilename, {
      valid: [
        // Literal strings (if allowLiterals is true)
        {
          code: 'fs.readFile("/path/to/file.txt", callback);',
          options: [{ allowLiterals: true }],
        },
        /**
         * MOVED FROM `invalid` on 2026-08-17. This test pinned a false positive.
         *
         * It sat directly beside `fs.readFile("../../../etc/passwd")` as though
         * the two were one shape. They are not: the literal branch tested
         * `/\.\.[/\\]/`, so it matched every relative path that walks up a
         * directory, and a census of ALL 37 findings this rule produces over
         * 3.0M lines of open-source code found exactly that to be its single
         * largest false-positive class — `cp('../../../docs', …)`,
         * `readFile('../package.json')`.
         *
         * Traversal is an attacker steering a path. A literal is fixed by
         * whoever typed it, so the only literal worth reporting is one that
         * already arrives somewhere sensitive. See `targetsSensitiveLocation`
         * and `literal-paths.test.ts`.
         */
        {
          options: [{ reportUnresolvedPaths: true }],
          code: 'fs.readFile("../config.json", callback);',
        },
      ],
      invalid: [
        // A hardcoded path is a finding only when it ARRIVES somewhere
        // sensitive. `../../../etc/passwd` does; `../config.json` does not, and
        // it moved to `valid` on 2026-08-17 — see the note there.
        {
          options: [{ reportUnresolvedPaths: true }],
          code: 'fs.readFile("../../../etc/passwd", callback);',
          errors: [{ messageId: 'fsPathTraversal' }],
        },
        // Note: Rule only checks fs.method() directly, not imported/aliased calls
        // These would need rule enhancement to detect
      ],
    });
  });

  describe('Options', () => {
    ruleTester.run('options testing', detectNonLiteralFsFilename, {
      valid: [
        {
          code: 'fs.readFile("/path/to/file.txt", callback);',
          options: [{ allowLiterals: true }],
        },
      ],
      invalid: [
        {
          code: 'fs.readFile(userPath, callback);',
          options: [{ allowLiterals: true, reportUnresolvedPaths: true }],
          errors: [
            {
              messageId: 'fsPathTraversal',
              // Note: Rule may not provide suggestions in all cases
            },
          ],
        },
        // Note: Rule only checks fs.method() directly, not imported calls
      ],
    });
  });

  describe('Uncovered Lines', () => {
    // Line 297: Default case in generateRefactoringSteps - triggered when method is not readFile, writeFile, stat, or readdir
    ruleTester.run(
      'line 297 - default case in generateRefactoringSteps',
      detectNonLiteralFsFilename,
      {
        valid: [],
        invalid: [
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.unlink(userPath);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.mkdir(userDir, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.rmdir(userDir);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );

    // Line 319: Default case in determineRiskLevel - triggered when operation is not defined or riskLevel is not 'high'
    ruleTester.run(
      'line 319 - default case in determineRiskLevel',
      detectNonLiteralFsFilename,
      {
        valid: [],
        invalid: [
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.access(userPath, callback);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          {
            options: [{ reportUnresolvedPaths: true }],
            code: 'fs.appendFile(userPath, data);',
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );

    // Line 338: Early return in checkFsCall when method is not in dangerousMethods
    ruleTester.run(
      'line 338 - early return when method not dangerous',
      detectNonLiteralFsFilename,
      {
        valid: [
          // These methods might not be considered dangerous by the rule
          {
            code: 'fs.constants.F_OK;',
          },
          {
            code: 'fs.createReadStream("/safe/path");',
          },
        ],
        invalid: [],
      },
    );
  });

  /**
   * TDD Tests: False Positive Reduction
   * These tests define expected behavior for safe patterns that should NOT trigger warnings.
   * Currently these tests may fail - the rule needs to be updated to pass them.
   *
   * Issue: Benchmark revealed FPs on validated path patterns
   * Benchmark: eslint-benchmark-suite/benchmarks/fn-fp-comparison
   */
  describe('False Positive Reduction (TDD)', () => {
    ruleTester.run(
      'validated paths with startsWith should not trigger',
      detectNonLiteralFsFilename,
      {
        valid: [
          // FP Fix #1: Path validated with path.resolve + startsWith check
          {
            code: `
            const fs = require('fs');
            const path = require('path');
            
            const SAFE_DIR = '/var/app/uploads';
            
            function readUserFile(filename) {
              const safePath = path.resolve(SAFE_DIR, path.basename(filename));
              if (!safePath.startsWith(SAFE_DIR + path.sep)) {
                throw new Error('Path traversal detected');
              }
              return fs.readFileSync(safePath, 'utf8');
            }
          `,
          },
          // FP Fix #2: Path validated inline before fs call
          {
            code: `
            const userPath = path.resolve(baseDir, userInput);
            if (userPath.startsWith(baseDir)) {
              fs.readFile(userPath, callback);
            }
          `,
          },
          // FP Fix #3: Path validated with realpath (symlink-safe)
          {
            code: `
            const realPath = fs.realpathSync(userPath);
            if (realPath.startsWith(allowedDir)) {
              fs.readFile(realPath, callback);
            }
          `,
          },
        ],
        invalid: [],
      },
    );

    ruleTester.run(
      'path.join with only literals should not trigger',
      detectNonLiteralFsFilename,
      {
        valid: [
          // FP Fix #4: path.join with all literal segments
          {
            code: `
            fs.readFile(path.join(__dirname, 'data', 'config.json'), callback);
          `,
          },
          // FP Fix #5: path.resolve with literal paths
          {
            code: `
            fs.writeFile(path.resolve('/app', 'logs', 'app.log'), data, callback);
          `,
          },
        ],
        invalid: [],
      },
    );

    ruleTester.run(
      'dangerous patterns should still be flagged',
      detectNonLiteralFsFilename,
      {
        valid: [],
        invalid: [
          // No validation - should still be flagged
          {
            options: [{ reportUnresolvedPaths: true }],
            code: `
            fs.readFile(userPath, callback);
          `,
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          // Validation on wrong path - should still be flagged
          {
            options: [{ reportUnresolvedPaths: true }],
            code: `
            if (otherPath.startsWith(baseDir)) {
              fs.readFile(userPath, callback);
            }
          `,
            errors: [{ messageId: 'fsPathTraversal' }],
          },
          // Dynamic segments in path.join
          {
            options: [{ reportUnresolvedPaths: true }],
            code: `
            fs.readFile(path.join(__dirname, userInput, 'file.txt'), callback);
          `,
            errors: [{ messageId: 'fsPathTraversal' }],
          },
        ],
      },
    );
  });

  /**
   * Benchmark FP Regression Tests
   * Source: eslint-benchmark-suite/benchmarks/fn-fp-comparison/fixtures/safe/safe-patterns.js
   */
  describe('Benchmark FP Regression', () => {
    ruleTester.run(
      'benchmark FP: safe_path_allowlist',
      detectNonLiteralFsFilename,
      {
        valid: [
          // Allowlist validation before file access is SAFE
          {
            code: `
            const fs = require('fs');
            const path = require('path');
            const ALLOWED_FILES = ['config.json', 'readme.txt', 'data.csv'];
            function readConfig(filename) {
              if (!ALLOWED_FILES.includes(filename)) {
                throw new Error('File not allowed');
              }
              return fs.readFileSync(path.join('./config', filename));
            }
          `,
          },
        ],
        invalid: [],
      },
    );

    ruleTester.run(
      'benchmark FP: safe_path_regex',
      detectNonLiteralFsFilename,
      {
        valid: [
          // Regex validation of filename characters is SAFE
          {
            code: `
            const fs = require('fs');
            const path = require('path');
            function readUpload(filename) {
              if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
                throw new Error('Invalid filename characters');
              }
              return fs.readFileSync(path.join('./uploads', filename));
            }
          `,
          },
        ],
        invalid: [],
      },
    );
  });
});

describe('module-binding fallback', () => {
  ruleTester.run('binding shapes', detectNonLiteralFsFilename, {
    valid: [
      // Resolves to fs but the path is a namespace, not a method — nothing to check.
      `const p = require('fs').promises; use(p);`,
      // Resolves to a different module entirely.
      `const os = require('node:os'); os.hostname(userInput);`,
      // Deeper than fs.promises.<method> — not a recognised sink shape.
      `const x = require('fs').promises.constants.COPYFILE_EXCL; use(x);`,
    ],
    invalid: [
      // Method plucked onto a variable.
      {
        name: 'fs.readFile() with no path argument is reported when reportUnresolvedPaths is on',
        code: `var one = require('fs').readFile; one(filename);`,
        errors: 1,
      },
      {
        code: `var one = require('node:fs').readFile; one(filename);`,
        errors: 1,
      },
      // promises namespace bound through a variable.
      {
        code: `var p = require('fs').promises; p.readFile(filename);`,
        errors: 1,
      },
      // Drop-in module.
      {
        code: `var fse = require('fs-extra'); fse.readFile(filename);`,
        errors: 1,
      },
    ],
  });
});

/**
 * Regression lock — composed free variables.
 *
 * `isFreeVariable` inspects a bare Identifier only, so a path ASSEMBLED around an
 * unresolvable name — a template interpolation, a `path.resolve` argument, a `+`
 * concatenation — fell through to `reportUnresolvedPaths` (default false) and stayed
 * silent. These were the last two open cases on eslint-plugin-security's own corpus;
 * closing them took weighted parity from 96.1% to 100%.
 *
 * Both invalid cases below PASS (i.e. report nothing) on the unfixed rule.
 */
ruleTester.run(
  'lock: a path composed from a free variable is reported',
  detectNonLiteralFsFilename,
  {
    valid: [
      // Everything provably constant must stay silent — the guard against over-firing.
      { code: "const fs = require('fs'); fs.readFile('./config.json');" },
      {
        code: "const fs = require('fs'); const NAME = 'a.txt'; fs.readFile(`./data/${NAME}`);",
      },
      {
        code: "const fs = require('fs'); const path = require('path'); fs.readFileSync(path.join(__dirname, 'x.txt'));",
      },
    ],
    invalid: [
      {
        // Free variable inside a template interpolation.
        code: "const fs = require('fs'); fs.readFile(`template with ${filename}`);",
        errors: 1,
      },
      {
        // Free variable as a call argument.
        code: "import fs from 'fs'; import path from 'path'; const key = fs.readFileSync(path.resolve(__dirname, foo));",
        errors: 1,
      },
    ],
  },
);

/**
 * Regression lock — build-time constants must survive the free-variable walk.
 *
 * ESLint resolves no Node globals by default, so a bare `__dirname` reads as an
 * unresolved free variable. Without an isBuildTimeConstant short-circuit inside
 * containsFreeVariable, `path.join(__dirname, '../templates')` — a path fixed at build
 * time — was reported. Found by hand-reading a sample of real-source findings; it was a
 * false positive introduced by the fix that closed the last two parity cases.
 */
ruleTester.run(
  'lock: __dirname-rooted constant paths stay silent',
  detectNonLiteralFsFilename,
  {
    valid: [
      {
        code: "const fs = require('fs'); const path = require('path'); fs.readdir(path.join(__dirname, '../templates'), cb);",
      },
      {
        code: "const fs = require('fs'); const path = require('path'); fs.readFileSync(path.resolve(__dirname, 'x.txt'));",
      },
      { code: "const fs = require('fs'); fs.readFile(`./config/app.json`);" },
    ],
    invalid: [
      {
        // The free variable is still caught when it is genuinely free.
        code: "const fs = require('fs'); const path = require('path'); fs.readFileSync(path.resolve(__dirname, foo));",
        errors: 1,
      },
    ],
  },
);

/**
 * Regression lock — concatenation is a composition path too.
 *
 * containsFreeVariable recurses through template interpolations, call arguments AND `+`
 * concatenation. The concatenation arm closes `readFile('./' + filename)`, which is the same
 * unknowable path as the template and call forms.
 */
ruleTester.run(
  'lock: a free variable reached through concatenation',
  detectNonLiteralFsFilename,
  {
    valid: [
      {
        code: "const fs = require('fs'); fs.readFile('./data/' + 'app.json');",
      },
    ],
    invalid: [
      {
        code: "const fs = require('fs'); fs.readFile('./data/' + filename);",
        errors: 1,
      },
      {
        code: "const fs = require('fs'); fs.readFile(filename + '.json');",
        errors: 1,
      },
    ],
  },
);

/**
 * Regression lock — composition depth is NOT a bound.
 *
 * containsFreeVariable used to stop at depth 4, so an unresolvable name buried six calls
 * down did not report, and this lock pinned that as "a deliberate bound". It was a false
 * negative: the walk only ever moves to sub-nodes, so it needs no bound to terminate, and
 * the one walk that can cycle (a `const` hop) now cuts the cycle itself. The deep case is
 * reported like the shallow one.
 */
ruleTester.run(
  'lock: composition depth is not bounded',
  detectNonLiteralFsFilename,
  {
    valid: [],
    invalid: [
      {
        code: "const fs = require('fs'); fs.readFile(a(b(c(d(e(f(deepName)))))));",
        errors: 1,
      },
      {
        code: "const fs = require('fs'); fs.readFile(a(b(shallowName)));",
        errors: 1,
      },
    ],
  },
);

/**
 * `taintSources` and `additionalMethods` — the two live options no test had
 * ever set, so their branches shipped unexecuted. (A third,
 * `allowedExtensions`, was declared in the schema alone and read by nothing;
 * it is deleted, see the note in the rule source.)
 *
 * Each is a PAIR on identical source: default verdict and configured verdict,
 * opposite to each other.
 *
 * `taintSources` REPLACES the built-in `['process']` rather than extending it,
 * which the narrowing case pins. That matters more here than elsewhere: the
 * default is deliberately `process` ONLY, because request roots belong to
 * `no-arbitrary-file-access` and listing them in both rules double-reports one
 * line at two severities.
 */
ruleTester.run(
  'detect-non-literal-fs-filename — taintSources',
  detectNonLiteralFsFilename,
  {
    valid: [
      // CONTROL for widening: `job` is not a root, so the concatenation carries
      // no attacker-reachable part.
      "fs.readFileSync('/etc/app/' + job.env.NAME);",
      // NARROWING: a root list without `process` silences the case the default
      // reports — proof the option replaces rather than extends.
      {
        code: "fs.readFileSync('/etc/app/' + process.env.NAME);",
        options: [{ taintSources: ['job'] }],
      },
    ],
    invalid: [
      // WIDENING: naming the queue payload as a root makes the identical first
      // valid case report.
      {
        code: "fs.readFileSync('/etc/app/' + job.env.NAME);",
        options: [{ taintSources: ['job'] }],
        errors: [{ messageId: 'fsPathTraversal' }],
      },
      // CONTROL for narrowing: identical source, default roots.
      {
        code: "fs.readFileSync('/etc/app/' + process.env.NAME);",
        errors: [{ messageId: 'fsPathTraversal' }],
      },
    ],
  },
);

ruleTester.run(
  'detect-non-literal-fs-filename — additionalMethods',
  detectNonLiteralFsFilename,
  {
    valid: [
      // CONTROL: `slurpSync` is not a built-in fs method, so the same traversal
      // through the same fs binding is not judged.
      "const fs = require('fs'); fs.slurpSync('/etc/app/' + process.env.NAME);",
    ],
    invalid: [
      // Naming the method makes the identical source report. This is the whole
      // point of the option: a project whose fs surface includes helpers the
      // rule has never heard of is otherwise invisible to it.
      //
      // Note the receiver still has to resolve to the fs module — the option
      // extends the METHOD list, it does not make every call on every object a
      // filesystem write. `myFs.slurpSync(...)` with no `require('fs')` in view
      // stays quiet even with the option set, which is the correct trade: this
      // rule reports at CRITICAL and must not fire on an arbitrary method call
      // that happens to share a name.
      {
        code: "const fs = require('fs'); fs.slurpSync('/etc/app/' + process.env.NAME);",
        options: [{ additionalMethods: ['slurpSync'] }],
        errors: [{ messageId: 'fsPathTraversal' }],
      },
      {
        code: "import fs from 'node:fs'; fs.slurpSync('/etc/app/' + process.env.NAME);",
        options: [{ additionalMethods: ['slurpSync'] }],
        errors: [{ messageId: 'fsPathTraversal' }],
      },
    ],
  },
);
