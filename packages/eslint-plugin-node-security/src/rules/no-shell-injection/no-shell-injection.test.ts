/**
 * Tests for no-shell-injection rule
 * Security: CWE-78 - OS Command Injection
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noShellInjection } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

/**
 * FIXTURE REALISM — every shell call below now imports child_process.
 *
 * They did not. The rule matched on the callee's NAME, so a bare `exec(...)`
 * with no import qualified, and the fixtures encoded that: 12 invalid cases
 * asserted a CWE-78 CVSS 9.8 report on code that imports nothing at all.
 *
 * That is the shape the rule now refuses, because it is also `db.exec(sql)`
 * from better-sqlite3 and every local helper called `exec` — probed on the
 * shipped rule, a SQLite DDL statement was reported as command injection.
 *
 * A fixture written to reach a branch certifies that branch's behaviour as
 * intended. These now certify the behaviour a user actually wants.
 */
describe('no-shell-injection', () => {
  describe('Valid - Safe Patterns', () => {
    ruleTester.run('valid - literal strings are safe', noShellInjection, {
      valid: [
        // The two halves of the template-literal shell fix that must STAY
        // silent. Accepting backticks as a static shell path is only correct
        // if it does not also swallow the cases where there is no shell: an
        // empty template names none, and an interpolated one is not static.
        {
          // The whole point of passing argv as an array: with no shell, node
          // execs the binary directly and the element is one opaque argument.
          // Inspecting args elements unconditionally would turn the SAFE
          // spelling into a false positive, which is worse than the FN it fixes.
          name: 'a dynamic args element without a shell is real argv, not injection',
          code: "import { spawn } from 'node:child_process';\nspawn('git', [`clone ${userRepo}`]);",
        },
        {
          name: 'an empty template-literal shell is not a shell',
          code: "import { execFile } from 'node:child_process';\nexecFile(`ls ${userInput}`, { shell: `` });",
        },
        {
          name: 'a dynamic template-literal shell is not statically truthy',
          code: "import { execFile } from 'node:child_process';\nexecFile(`ls ${userInput}`, { shell: `${sh}` });",
        },
        // Literal string — no injection surface
        {
          name: 'a literal command',
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexec('ls -la /tmp');",
        },
        // execSync with literal — safe
        {
          name: 'a literal execSync command has no injection surface',
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexecSync('git status');",
        },
        // spawn with args array — structurally safe parameterization form
        {
          name: 'spawn with an args array and no shell is the safe parameterisation',
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nspawn('git', ['clone', userRepo]);",
        },
        // execFile routes via PATH-safe mechanism
        {
          name: 'execFile with a literal binary and an argument array has no shell',
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexecFile('/usr/bin/git', ['clone', userRepo]);",
        },
        // exec with plain identifier — indirect; data-flow out of scope
        {
          name: 'exec of a bare identifier is not followed (data flow out of scope)',
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexec(command);",
        },
        // Template literal with no expressions — just a tagged string
        {
          name: 'a template literal with no expressions is a fixed command',
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexec(`git status`);",
        },
        // member form with literal
        {
          code: "import * as child_process from 'node:child_process';\nchild_process.exec('ls -la');",
        },
        // execFileSync — safe parameterized form
        {
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexecFileSync('npm', ['install']);",
        },
        // spawnSync — safe parameterized form
        {
          code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nspawnSync('git', ['pull', '--rebase']);",
        },
        // Without a shell there is no shell to inject into: an interpolated
        // program name is CWE-114, which detect-child-process owns. Reporting
        // it here as CWE-78 is the regression this plugin already paid for.
        {
          name: 'spawn with an interpolated command but no shell option stays silent',
          code: "import { spawn } from 'node:child_process';\nspawn(`tar -xzf ${archivePath}`);",
        },
        {
          name: 'spawn with shell explicitly false stays silent',
          code: "import { spawn } from 'node:child_process';\nspawn(`tar -xzf ${archivePath}`, { shell: false });",
        },
        // A non-literal shell value is not statically truthy; stay silent
        // rather than guess.
        {
          name: 'spawn with a non-literal shell value stays silent',
          code: "import { spawn } from 'node:child_process';\nspawn(`tar -xzf ${archivePath}`, { shell: useShell });",
        },
        // The argv form keeps its arguments out of the command string, so the
        // existing shape gate must keep it silent even with a shell.
        {
          name: 'spawn argv form with shell true stays silent here',
          code: "import { spawn } from 'node:child_process';\nspawn('npm', ['install', packageName], { shell: true });",
        },
        // Module evidence still governs: a local helper named spawn is not
        // child_process.
        {
          name: 'a local spawn helper with shell true is not child_process',
          code: 'function spawn(cmd, opts) {}\nspawn(`tar -xzf ${archivePath}`, { shell: true });',
        },
      ],
      invalid: [],
    });
  });

  describe('Invalid - Shell Injection Vulnerabilities', () => {
    ruleTester.run(
      'invalid - template literal with expression',
      noShellInjection,
      {
        valid: [],
        invalid: [
          // Template literal with expression — injection surface in command
          {
            name: 'a shell command built from a user value',
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nexec(`git clone ${userRepo}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
          // execSync with concatenation
          {
            name: 'reports execSync of a concatenated command because the shell parses the appended path',
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexecSync('rm -rf ' + path);",
            errors: [{ messageId: 'shellInjection' }],
          },
          // Multiple expressions in template
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nexec(`ls ${dir} | grep ${pattern}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
          // Concat chain
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst cmd = 'git'; exec(cmd + ' ' + userInput);",
            errors: [{ messageId: 'shellInjection' }],
          },
          // member form with template literal
          {
            code: 'import * as child_process from "node:child_process";\nchild_process.exec(`rm -rf ${dir}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
          // execSync with template literal
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nexecSync(`npm install ${packageName}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
        ],
      },
    );
  });

  // ── FP lock: an interpolation that can only ever be one literal ─────────
  //
  // Corpus: Shopify/cli `bin/get-graphql-schemas.js:207`
  //   const localDir = schema.repo === 'world' ? '//' : schema.repo
  //   const localRepoDirectory = execSync(`/opt/dev/bin/dev cd --no-chdir ${localDir}`)
  //
  // Reported at CRITICAL (CVSS 9.8). `schema` walks a module-level table whose
  // seven rows all hardcode `repo: 'world'`, so both arms of the ternary are
  // the literal `'//'` and the command has exactly one spelling. The rule did
  // no constant folding at all — the shape of the argument was the whole test —
  // so every case below reported on the old predicate.
  describe('Constant Folding', () => {
    ruleTester.run(
      'folded interpolations are not injection',
      noShellInjection,
      {
        valid: [
          // The corpus shape, reduced to the parts that matter.
          `const schemas = [
           {owner: 'shop', repo: 'world', pathToFile: 'a.graphql'},
           {owner: 'shop', repo: 'world', pathToFile: 'b.graphql'},
         ];
         function fetchFilesFromLocal() {
           for (const schema of schemas) {
             const localDir = schema.repo === 'world' ? '//' : schema.repo
             execSync(\`/opt/dev/bin/dev cd --no-chdir \${localDir}\`)
           }
         }`,
          // The individual folds, each on its own.
          'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst dir = \'/srv\'; execSync(`ls ${dir}`);',
          "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from \"node:child_process\";\nconst dir = cond ? '/a' : '/b'; execSync(`ls ${dir}`);",
          "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from \"node:child_process\";\nconst dir = '/a' + '/b'; execSync(`ls ${dir}`);",
          'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst dir = `/a`; execSync(`ls ${dir}`);',
          'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst n = 3; execSync(`head -n ${n} f`);',
          'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst cfg = {dir: \'/srv\'}; execSync(`ls ${cfg.dir}`);',
          'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst cfg = {dir: \'/srv\'}; const c = cfg; execSync(`ls ${c.dir}`);',
          "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from \"node:child_process\";\nconst rows = [{d: '/a'}, {d: '/b'}]; for (const row of rows) { execSync(`ls ${row.d}`); }",
          'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst rows = [{d: \'/a\'}]; const alias = rows; for (const row of alias) { execSync(`ls ${row.d}`); }',
          'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nfor (const row of [{d: \'/a\'}]) { execSync(`ls ${row.d}`); }',
        ],
        invalid: [
          // A `let` can be reassigned between the declaration and the use, so its
          // initializer proves nothing.
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nlet dir = '/srv'; execSync(`ls ${dir}`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          // One unresolved arm poisons the ternary.
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst dir = cond ? '/a' : userDir; execSync(`ls ${dir}`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          // Corpus: Shopify/cli `packages/plugin-cloudflare/src/install-cloudflared.ts:135`
          // — `filename` comes off a parameter through `basename()`. Unresolved
          // is not safe, and this one must keep reporting.
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nfunction installMacos(binTarget) { const filename = basename(`${binTarget}.tgz`); execSync(`tar -xzf ${filename}`); }',
            errors: [{ messageId: 'shellInjection' }],
          },
          // A non-`+` binary operator is not string assembly.
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst n = 1 - 0; execSync(`head -n ${n} f`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          // Property shapes the fold refuses: a spread, a computed key, and a
          // missing key all mean this object does not decide the value.
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst cfg = {...base, dir: '/srv'}; execSync(`ls ${cfg.dir}`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst cfg = {[k]: '/srv', dir: '/srv'}; execSync(`ls ${cfg.other}`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst cfg = {dir: '/srv'}; execSync(`ls ${cfg.missing}`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst cfg = {dir: '/srv'}; execSync(`ls ${cfg[k]}`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            // A private field read, which needs an enclosing class — `cfg.#p` at
            // top level is a private name outside a class body and cannot parse.
            // typescript-eslint tolerated it, so this case ran on code that
            // could never exist; the class is what makes it the interpolation
            // through a private member it was written to be.
            name: 'a private field interpolated into the command string',
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nclass C { #p = '/srv'; run() { execSync(`ls ${this.#p}`); } }",
            errors: [{ messageId: 'shellInjection' }],
          },
          // Loop shapes the fold refuses.
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nfor (const row of rows) { execSync(`ls ${row.d}`); }',
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst rows = [{d: '/a'}, other]; for (const row of rows) { execSync(`ls ${row.d}`); }",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst rows = ['/a', , '/b']; for (const row of rows) { execSync(`ls ${row.d}`); }",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nlet rows = [{d: '/a'}]; for (const row of rows) { execSync(`ls ${row.d}`); }",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst rows = notAnArray; for (const row of rows) { execSync(`ls ${row.d}`); }",
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nfor (const row in rows) { execSync(`ls ${row.d}`); }',
            errors: [{ messageId: 'shellInjection' }],
          },
          // A `let` loop binding can be reassigned inside the body.
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst rows = [{d: '/a'}]; for (let row of rows) { execSync(`ls ${row.d}`); }",
            errors: [{ messageId: 'shellInjection' }],
          },
          // The iterable is neither an array literal nor a name bound to one.
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nfor (const row of getRows()) { execSync(`ls ${row.d}`); }',
            errors: [{ messageId: 'shellInjection' }],
          },
          // A destructured binding has no plain identifier to follow.
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst {dir} = cfg; execSync(`ls ${dir}`);",
            errors: [{ messageId: 'shellInjection' }],
          },
          // A parameter is decided by the caller.
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nfunction run(dir) { execSync(`ls ${dir}`); }',
            errors: [{ messageId: 'shellInjection' }],
          },
          // An unresolvable name.
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nexecSync(`ls ${nowhere}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
          // Mutually-recursive `const`s terminate at the depth limit rather than
          // blowing the stack — once through the value fold, once through the
          // object resolver, once through the array resolver.
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst chain = a; const a = chain; execSync(`ls ${chain}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst chain = a; const a = chain; execSync(`ls ${chain.d}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst chain = a; const a = chain; for (const row of chain) { execSync(`ls ${row.d}`); }',
            errors: [{ messageId: 'shellInjection' }],
          },
          // A RegExp literal is not a constant string.
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nconst r = /x/; execSync(`ls ${r}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
        ],
      },
    );
  });

  describe('Benchmark FP/FN Regression', () => {
    ruleTester.run(
      'benchmark regression - no FPs on safe patterns',
      noShellInjection,
      {
        valid: [
          // spawn with user-controlled args — safe because args[] is the parameterized form
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nspawn('git', ['clone', userInput], { shell: false });",
          },
          // execFile — PATH-safe; first arg is binary path, second is args array
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexecFile('/bin/ls', [userDir]);",
          },
          // Indirect variable reference — too indirect for structural detection
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nconst cmd = buildSafeCommand(input); exec(cmd);",
          },
          // Literal-only exec even with trailing callback
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexec('ls -la', (err, stdout) => console.log(stdout));",
          },
        ],
        invalid: [
          // TP: classic exec injection
          {
            code: "import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from 'node:child_process';\nexec('find ' + userPath + ' -name \"*.js\"');",
            errors: [{ messageId: 'shellInjection' }],
          },
          // TP: template literal in execSync
          {
            code: 'import { exec, execSync, spawn, spawnSync, execFile, execFileSync } from "node:child_process";\nexecSync(`ping -c 1 ${host}`);',
            errors: [{ messageId: 'shellInjection' }],
          },
        ],
      },
    );
  });
});

/**
 * REGRESSION LOCK — the callee must resolve to child_process.
 *
 * `fnName = callee.property.name` matched EVERY `.exec()` in the ecosystem.
 * Probed on the shipped rule, better-sqlite3's `db.exec(sql)` was reported as
 * CWE-78 "Shell command injection" at CVSS 9.8, while detect-child-process —
 * which does resolve the binding — stayed correctly quiet on the same file.
 *
 * This rule is `error` in `recommended` and had `schema: []`, so a consumer
 * using better-sqlite3, knex, or any local helper named `exec` got a CRITICAL
 * false positive with no way to configure it away.
 *
 * The valid cases here FAIL on the pre-fix rule.
 */
ruleTester.run(
  'no-shell-injection-requires-module-evidence',
  noShellInjection,
  {
    valid: [
      {
        // The regression this rule's `requireModuleEvidence` option exists for:
        // `.exec` is not evidence of child_process, and reporting it here
        // published CVSS 9.8 "Shell command injection" on a SQLite DDL
        // statement. Named here because the claim is the whole reason the
        // option defaults on.
        name: 'better-sqlite3 db.exec is not a shell, even with interpolation',
        code: 'const db = require("better-sqlite3")("app.db"); db.exec(`CREATE TABLE ${tenant}_events (id INT)`);',
      },
      'import { exec } from "./lib/logger-shell"; exec(`audit: user ${userId}`);',
    ],
    invalid: [
      {
        code: 'db.exec(`CREATE TABLE ${tenant}_events (id INT)`);',
        options: [{ requireModuleEvidence: false }],
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        name: 'with module evidence off, a bare exec call is judged by its spelling',
        code: 'exec(`git clone ${req.query.url}`);',
        options: [{ requireModuleEvidence: false }],
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        code: 'const cp = require("child_process"); cp.exec("git clone " + req.query.url);',
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        code: 'const { exec } = require("child_process"); exec("git clone " + req.query.url);',
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        code: 'import { exec } from "node:child_process"; exec(`git clone ${req.query.url}`);',
        errors: [{ messageId: 'shellInjection' }],
      },
      // `{ shell: true }` routes the command string through /bin/sh, so the
      // spawn family becomes the same CWE-78 sink as exec. The rule's own docs
      // print this shape under "Examples of incorrect code" —
      // docs/rules/no-shell-injection.md:43-45 — and list the fix at :76.
      {
        name: 'spawn with shell true runs the interpolated string through a shell',
        code: "import { spawn } from 'node:child_process';\nspawn(`tar -xzf ${archivePath}`, { shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        name: 'spawnSync with shell true runs the interpolated string through a shell',
        code: "import { spawnSync } from 'node:child_process';\nspawnSync(`tar -xzf ${archivePath}`, { shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        name: 'execFile with shell true runs the interpolated string through a shell',
        code: "import { execFile } from 'node:child_process';\nexecFile(`tar -xzf ${archivePath}`, { shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        name: 'execFileSync with shell true runs the interpolated string through a shell',
        code: "import { execFileSync } from 'node:child_process';\nexecFileSync(`tar -xzf ${archivePath}`, { shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      // A shell named by path is still a shell.
      {
        name: 'a string shell path is still a shell',
        code: "import { spawn } from 'node:child_process';\nspawn('tar -xzf ' + archivePath, { shell: '/bin/bash' });",
        errors: [{ messageId: 'shellInjection' }],
      },
      // The option key must be read as a key, not as an identifier spelling.
      {
        name: 'a quoted shell key is still the shell option',
        code: "import { spawn } from 'node:child_process';\nspawn(`tar -xzf ${archivePath}`, { 'shell': true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      // execFile puts its options after an args array, so the options object
      // is not at a fixed index.
      {
        name: 'execFile options after an args array are still found',
        code: "import { execFile } from 'node:child_process';\nexecFile(`tar -xzf ${archivePath}`, [], { shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      // shell is found past unrelated options and past a spread.
      {
        name: 'shell is found alongside other options',
        code: "import { spawn } from 'node:child_process';\nspawn(`tar -xzf ${archivePath}`, { cwd: '/tmp', shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        name: 'shell is found after a spread in the options object',
        code: "import { spawn } from 'node:child_process';\nspawn(`tar -xzf ${archivePath}`, { ...baseOpts, shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      // A shell named by a BACKTICK path is as static as a quoted one, and
      // node accepts either. Reading only `Literal` as static meant the
      // backtick form scored as "not statically truthy" and suppressed the
      // report entirely — a false negative on the exact CWE-78 this rule is
      // for. Reported by CodeRabbit on #1037 and reproduced before the fix.
      {
        // With shell:true node joins argv into ONE shell string, unescaped, so
        // a metacharacter in an element executes. The rule read only
        // `arguments[0]`, so this — the shape people reach for *believing* the
        // array makes it safe — went unreported. CodeRabbit on #1037.
        name: 'a dynamic args element under a shell is an injection',
        code: "import { spawn } from 'node:child_process';\nspawn('git', [`clone ${userRepo}`], { shell: true });",
        errors: [{ messageId: 'shellInjection' }],
      },
      {
        name: 'a shell path written as a template literal still counts',
        code: "import { execFile } from 'node:child_process';\nexecFile(`ls ${userInput}`, { shell: `/bin/bash` });",
        errors: [{ messageId: 'shellInjection' }],
      },
    ],
  },
);
