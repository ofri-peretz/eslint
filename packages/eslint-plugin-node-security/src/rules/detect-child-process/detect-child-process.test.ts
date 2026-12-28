/**
 * Comprehensive tests for detect-child-process rule
 * Security: CWE-78 (Command Injection)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { detectChildProcess } from './index';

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

/**
 * The pre-inversion contract: any dynamic argument is a finding.
 *
 * Measured on the 8-repo corpus that produced 14 findings and zero command
 * injections — every one a build script running a command it assembled from
 * its own literals and paths. The default now requires evidence that an
 * attacker steers the command; these cases keep pinning the callee resolution,
 * import/require tracking and message plumbing through the restoring option.
 */
const UNRESOLVED = [{ reportUnresolvedCommands: true }];

describe('detect-child-process', () => {
  describe('Valid Code', () => {
    ruleTester.run('valid - safe child process usage', detectChildProcess, {
      valid: [
        // Not child_process methods
        {
          name: 'a local binding that only happens to be named exec',
          code: 'const exec = myFunction; exec(command);',
        },
        {
          name: 'a method named exec on an arbitrary object is not child_process exec',
          code: 'obj.exec(command);',
        },
        // Note: Rule flags ALL child_process methods, even execFile/spawn
        // These are considered "safe" in practice but rule detects them
      ],
      invalid: [],
    });
  });

  describe('Invalid Code - exec()', () => {
    ruleTester.run('invalid - exec with dynamic commands', detectChildProcess, {
      valid: [],
      invalid: [
        {
          name: 'a shell command built by interpolation',
          code: 'child_process.exec(`git clone ${repoUrl}`);',
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        {
          name: 'a command built by concatenating a binding into exec',
          code: 'child_process.exec("git clone " + repoUrl);',
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        {
          name: 'execSync with an interpolated command',
          code: 'child_process.execSync(`npm install ${packageName}`);',
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        {
          code: `
            const command = getUserInput();
            child_process.exec(command);
          `,
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
      ],
    });
  });

  describe('Invalid Code - execFile/spawn (Rule flags dynamic args)', () => {
    ruleTester.run(
      'invalid - execFile and spawn with dynamic arguments',
      detectChildProcess,
      {
        valid: [
          // spawn/spawnSync with shell: false AND literal args are now correctly SAFE
          {
            name: 'shell: false on a literal spawn runs no shell',
            code: 'child_process.spawn("node", ["script.js"], { shell: false });',
          },
          {
            name: 'an all-literal spawnSync with shell: false runs no shell and takes no input',
            code: 'child_process.spawnSync("ls", ["-la"], { shell: false });',
          },
          // A LITERAL command with no shell is safe even when the argv array is
          // dynamic. `execFile` never uses a shell, so ["clone", repoUrl] reaches
          // execve as two argv entries — there is no interpreter to inject into.
          // Shopify/cli tree-kill.ts had three of these, in a file whose comment
          // says it uses spawn precisely to avoid shell injection.
          {
            name: 'allows execFile with an argument array and no shell because the URL is never parsed as a command',
            code: 'child_process.execFile("git", ["clone", repoUrl], { shell: false });',
          },
          {
            code: 'child_process.execFileSync("npm", ["install", packageName], { shell: false });',
          },
          // Same, with no options object at all — no shell is the default.
          { code: "child_process.spawn('pgrep', ['-lfP', parentPid]);" },
          {
            code: "child_process.spawn('taskkill', ['/pid', rootPid, '/T', '/F']);",
          },
        ],
        invalid: [
          // A literal command with a shell is a different matter: the argv array
          // is a script again, so a dynamic element can start a second process.
          {
            code: 'child_process.execFile("git", ["clone", repoUrl], { shell: true });',
            options: [{ reportUnresolvedCommands: true }],
            errors: [{ messageId: 'childProcessCommandInjection' }],
          },
        ],
      },
    );
  });

  describe('Invalid Code - spawn()', () => {
    ruleTester.run(
      'invalid - spawn with unsafe arguments',
      detectChildProcess,
      {
        valid: [],
        invalid: [
          {
            code: 'child_process.spawn("bash", ["-c", userCommand]);',
            options: UNRESOLVED,
            errors: [{ messageId: 'childProcessCommandInjection' }],
          },
          {
            code: 'child_process.spawn(userCommand, args);',
            options: UNRESOLVED,
            errors: [{ messageId: 'untrustedProgram' }],
          },
          {
            code: 'child_process.spawnSync("sh", ["-c", userInput]);',
            options: UNRESOLVED,
            errors: [{ messageId: 'childProcessCommandInjection' }],
          },
        ],
      },
    );
  });

  describe('Suggestions', () => {
    ruleTester.run('suggestions for fixes', detectChildProcess, {
      valid: [],
      invalid: [
        {
          code: 'child_process.exec(`git clone ${repoUrl}`);',
          options: UNRESOLVED,
          errors: [
            {
              messageId: 'childProcessCommandInjection',
              // Note: Rule provides suggestions but they don't have output (fix: () => null)
              // Test framework requires output for suggestions, so we don't test them here
            },
          ],
        },
      ],
    });
  });

  describe('Edge Cases', () => {
    ruleTester.run('edge cases', detectChildProcess, {
      valid: [
        // Literal strings (if allowLiteralStrings is true)
        {
          code: 'child_process.exec("git clone https://example.com/repo.git");',
          options: [{ allowLiteralStrings: true }],
        },
      ],
      invalid: [
        // Note: Rule only checks child_process.exec() directly, not imported calls
        // These would need rule enhancement to detect
      ],
    });
  });

  describe('Options', () => {
    ruleTester.run('options testing', detectChildProcess, {
      valid: [
        {
          code: 'child_process.exec("literal string");',
          options: [{ allowLiteralStrings: true }],
        },
        {
          code: 'child_process.spawn("node", ["script.js"]);',
          options: [{ allowLiteralSpawn: true }],
        },
      ],
      invalid: [
        {
          code: 'child_process.exec(userCommand);',
          options: [
            { allowLiteralStrings: true, reportUnresolvedCommands: true },
          ],
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
      ],
    });
  });

  describe('Edge Cases - Coverage', () => {
    ruleTester.run(
      'edge cases - default case in switch (line 251)',
      detectChildProcess,
      {
        valid: [],
        invalid: [
          // Test with execFileSync to trigger default case in generateRefactoringSteps (line 251)
          {
            code: 'child_process.execFileSync(userCommand, args);',
            options: UNRESOLVED,
            errors: [{ messageId: 'untrustedProgram' }],
          },
          // Test with fork to trigger default case
          {
            code: 'child_process.fork(userScript);',
            options: UNRESOLVED,
            errors: [{ messageId: 'untrustedProgram' }],
          },
          // Test with forkSync to trigger forkSync case in generateRefactoringSteps (lines 429-438)
          {
            code: 'child_process.forkSync(userScript);',
            options: UNRESOLVED,
            errors: [{ messageId: 'untrustedProgram' }],
          },
        ],
      },
    );

    ruleTester.run(
      'edge cases - non-dangerous method (line 290)',
      detectChildProcess,
      {
        valid: [
          // Test with a method that's NOT in dangerousMethods to cover line 290
          // Note: child_process doesn't have many other methods, but if one exists that's not dangerous,
          // it should be valid. However, since we can't easily test this without modifying the rule,
          // we'll test with a method that might not be in the default list
          {
            code: 'child_process.someOtherMethod(command);',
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
   * Issue: https://github.com/interlace-tools/eslint/issues/XXX
   * Benchmark: eslint-benchmark-suite/benchmarks/fn-fp-comparison
   */
  describe('False Positive Reduction (TDD)', () => {
    ruleTester.run(
      'safe execFile with literal command and args',
      detectChildProcess,
      {
        valid: [
          // FP Fix #1: execFile with literal command + literal args array is SAFE
          // The command is static, args are static - no injection possible
          {
            code: `
            const { execFile } = require('child_process');
            execFile('git', ['clone', 'https://github.com/user/repo.git'], (err, stdout) => {
              console.log(stdout);
            });
          `,
          },
          // FP Fix #2: execFile with literal command, variable args from allowlist
          {
            code: `
            const { execFile } = require('child_process');
            const ALLOWED_BRANCHES = ['main', 'develop', 'staging'];
            function checkoutBranch(branch) {
              if (ALLOWED_BRANCHES.includes(branch)) {
                execFile('git', ['checkout', branch], (err) => {
                  if (err) throw err;
                });
              }
            }
          `,
          },
          // FP Fix #3: spawn with shell: false and literal args (inherently safe)
          {
            code: `
            const { spawn } = require('child_process');
            const ls = spawn('ls', ['-la', '/tmp'], { shell: false });
          `,
            options: [{ allowLiteralSpawn: true }],
          },
          // FP Fix #4: execFileSync with literal command for build tools
          {
            code: `
            const { execFileSync } = require('child_process');
            execFileSync('npm', ['run', 'build'], { cwd: process.cwd() });
          `,
            options: [{ allowLiteralSpawn: true }],
          },
        ],
        invalid: [],
      },
    );

    ruleTester.run(
      'unsafe patterns should still be flagged',
      detectChildProcess,
      {
        valid: [],
        invalid: [
          // These should still be flagged - user input flows into command
          {
            code: `
            const { execFile } = require('child_process');
            execFile(userCommand, ['--version'], callback);
          `,
            options: UNRESOLVED,
            errors: [{ messageId: 'untrustedProgram' }],
          },
          {
            code: `
            const { execFile } = require('child_process');
            execFile('node', ['-e', userScript], callback);
          `,
            options: UNRESOLVED,
            errors: [{ messageId: 'childProcessCommandInjection' }],
          },
        ],
      },
    );
    /**
     * Benchmark FP Regression: safe_cmd_validated
     * execFile with allowlist-validated format inside template literal args
     * Source: eslint-benchmark-suite/benchmarks/fn-fp-comparison/fixtures/safe/safe-patterns.js
     */
    ruleTester.run(
      'benchmark FP: safe_cmd_validated - allowlist guard clause',
      detectChildProcess,
      {
        valid: [
          {
            code: `
            const { execFile } = require('child_process');
            const ALLOWED_FORMATS = ['png', 'jpg', 'gif'];
            function convert(format) {
              if (!ALLOWED_FORMATS.includes(format)) {
                throw new Error('Invalid format');
              }
              return execFile('convert', ['input.img', \`output.\${format}\`]);
            }
          `,
          },
        ],
        invalid: [],
      },
    );
  });
});

// ---------------------------------------------------------------------------
// Coverage-completion wave: dual-layer tests for previously untested branches.
// Layer 1: RuleTester fixtures through the real parser.
// Layer 2: direct unit tests of module-level helpers.
// ---------------------------------------------------------------------------
import { expect } from 'vitest';
import { generateRefactoringSteps } from './index';
import type { CommandPattern } from './index';

describe('detect-child-process — coverage completion', () => {
  describe('argument-shape edge cases', () => {
    ruleTester.run(
      'zero-arg and non-literal second-arg calls',
      detectChildProcess,
      {
        valid: [
          // execFile with an options object (non-array, non-literal) as the
          // second argument: exercises the `hasOnlyLiteralArgs` branch that
          // rejects a non-array second argument, and is then exempt because the
          // command is a literal and execFile never opens a shell.
          {
            code: `const cp = require('child_process'); cp.execFile('ls', { cwd: '/' }, cb);`,
          },
          // Second arg is a plain Literal (not an array) — hasOnlyLiteralArgs=true, execFile has no shell
          {
            code: `const cp = require('child_process'); cp.execFile('ls', '-l');`,
          },
          // spawn all-literal with NO options arg — default shell:false is safe
          {
            code: `const cp = require('child_process'); cp.spawn('ls', ['-l']);`,
          },
          // spawn all-literal with explicit { shell: false }
          {
            code: `const cp = require('child_process'); cp.spawn('ls', ['-l'], { shell: false });`,
          },
          // spawn all-literal with options object without a shell property
          {
            code: `const cp = require('child_process'); cp.spawn('ls', ['-l'], { cwd: '/tmp' });`,
          },
          // spawn all-literal with non-object options arg (identifier) — treated as default shell:false
          {
            code: `const legacyOpts = getOpts(); const cp = require('child_process'); cp.spawn('ls', ['-l'], legacyOpts);`,
          },
          // exec with a literal command + callback. This was pinned as REPORTED
          // under reportUnresolvedCommands, because the literal-exec exemption
          // demanded every argument be static and a callback never is. Owner
          // decision 2026-10-18: the option reports unresolved COMMANDS, and a
          // literal command is resolved — exec's second argument is never argv.
          {
            code: `const cp = require('child_process'); cp.exec('ls -l', function (err, out) {});`,
            options: UNRESOLVED,
          },
        ],
        invalid: [
          // exec() with zero arguments — hasOnlyLiteralArgs returns false on empty args
          {
            code: `const cp = require('child_process'); cp.exec();`,
            options: UNRESOLVED,
            errors: [{ messageId: 'childProcessCommandInjection' }],
          },
          // spawn all-literal but shell: true — unsafe
          {
            code: `const cp = require('child_process'); cp.spawn('ls', ['-l'], { shell: true });`,
            options: UNRESOLVED,
            errors: [{ messageId: 'childProcessCommandInjection' }],
          },
        ],
      },
    );
  });

  describe('allowLiteralStrings option', () => {
    ruleTester.run('legacy allowLiteralStrings path', detectChildProcess, {
      valid: [
        // Literal exec + callback allowed only via the legacy option
        {
          code: `const cp = require('child_process'); cp.exec('ls -l', function (err, out) {});`,
          options: [{ allowLiteralStrings: true }],
        },
      ],
      invalid: [],
    });
  });

  describe('additionalMethods option (no COMMAND_PATTERNS entry)', () => {
    ruleTester.run(
      'custom method reported with fallback metadata',
      detectChildProcess,
      {
        valid: [],
        invalid: [
          // 'doExec' has no COMMAND_PATTERNS entry: exercises the pattern=null fallbacks
          {
            code: `const { doExec } = require('child_process'); doExec(userInput);`,
            options: [
              { additionalMethods: ['doExec'], reportUnresolvedCommands: true },
            ],
            errors: [{ messageId: 'untrustedProgram' }],
          },
        ],
      },
    );
  });

  describe('allowlist guard-clause variants', () => {
    ruleTester.run('generic guards and ancestor guards', detectChildProcess, {
      valid: [
        // Pattern 1: call inside `if (ALLOWED.includes(arg))` ancestor
        {
          code: `
            const { execFile } = require('child_process');
            function go(fmt) {
              if (ALLOWED.includes(fmt)) {
                execFile('convert', [fmt]);
              }
            }
          `,
        },
        // Pattern 2 generic guard: includes() WITHOUT args + identifier call arg
        {
          code: `
            const { execFile } = require('child_process');
            function run(tool) {
              if (!getAllowed().includes()) {
                throw new Error('nope');
              }
              execFile(tool);
            }
          `,
        },
        // Pattern 2 generic guard: bare ReturnStatement consequent + array arg with identifier
        {
          code: `
            const { execFile } = require('child_process');
            function run2(tool) {
              if (!getAllowed().includes()) return;
              execFile('convert', [tool]);
            }
          `,
        },
      ],
      invalid: [],
    });
  });

  describe('import tracking (ESM)', () => {
    ruleTester.run('import declarations', detectChildProcess, {
      valid: [
        // Non-child_process import is ignored
        {
          code: `import fs from 'fs'; fs.readFile(userPath);`,
        },
      ],
      invalid: [
        // Named import
        {
          code: `import { exec } from 'child_process'; exec(cmd);`,
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // Default import alias
        {
          code: `import cp from 'child_process'; cp.exec(cmd);`,
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // Namespace import alias
        {
          code: `import * as child from 'child_process'; child.execSync(cmd);`,
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
      ],
    });
  });

  describe('require tracking (CJS)', () => {
    ruleTester.run('require declarator variants', detectChildProcess, {
      valid: [
        // Declarator without init
        {
          code: `let pending; pending = 1;`,
        },
        // require() with no argument
        {
          code: `const cp = require(); cp.exec('ls');`,
        },
        // require(dynamic) — not a literal
        {
          code: `const cp = require(moduleName); cp.exec('ls');`,
        },
        // require of a different module — alias NOT tracked
        {
          code: `const cp = require('fs'); cp.exec(userCmd);`,
        },
        // Destructured require of a different module
        {
          code: `const { exec } = require('os'); exec(userCmd);`,
        },
      ],
      invalid: [
        // Alias tracked from require('child_process')
        {
          code: `const cp = require('child_process'); cp.exec(userCmd);`,
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // Destructured with default value (AssignmentPattern) — falls back to key name
        {
          code: `const { exec = fallbackExec } = require('child_process'); exec(cmd);`,
          options: UNRESOLVED,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
      ],
    });
  });

  describe('generateRefactoringSteps (unit)', () => {
    const pattern = (method: string): CommandPattern => ({
      method,
      dangerous: true,
      vulnerability: 'command-injection',
      safeAlternatives: ['x'],
      example: { bad: 'b', good: ['g'] },
      effort: '1 minute',
    });

    it('returns method-specific steps for every known method', () => {
      expect(generateRefactoringSteps(pattern('exec'))).toContain(
        'Replace exec() with execFile() or spawn()',
      );
      expect(generateRefactoringSteps(pattern('execSync'))).toContain(
        'Replace exec() with execFile() or spawn()',
      );
      expect(generateRefactoringSteps(pattern('spawn'))).toContain(
        'cross-spawn for cross-platform safety',
      );
      expect(generateRefactoringSteps(pattern('execFile'))).toContain(
        'Replace execFile() with spawn() for better security',
      );
      expect(generateRefactoringSteps(pattern('execFileSync'))).toContain(
        'Replace execFileSync() with spawnSync() for better security',
      );
      expect(generateRefactoringSteps(pattern('spawnSync'))).toContain(
        'Handle synchronous execution properly',
      );
      expect(generateRefactoringSteps(pattern('fork'))).toContain(
        'Replace fork() with spawn() for Node.js scripts',
      );
      expect(generateRefactoringSteps(pattern('forkSync'))).toContain(
        'Replace forkSync() with spawnSync() for Node.js scripts',
      );
    });

    it('returns generic steps for a method without a dedicated case', () => {
      const steps = generateRefactoringSteps(pattern('customExec'));
      expect(steps).toContain('Identify the specific command execution need');
      expect(steps).toContain('Test with malicious inputs');
    });
  });

  // ── The inversion ──────────────────────────────────────────────────────
  // Every `valid` case is a verbatim shape from the 8-repo corpus scan and
  // reported before this change.
  describe('Build Commands Are Not Command Injection', () => {
    ruleTester.run('taint and a shell are both required', detectChildProcess, {
      valid: [
        // Shopify/cli packages/cli-kit/src/public/node/tree-kill.ts:73,89,102 —
        // three findings in a file that uses spawn precisely to avoid a shell.
        `const { spawn } = require('child_process');
         spawn('taskkill', ['/pid', rootPid, '/T', '/F']);`,
        `const { spawn } = require('child_process');
         spawn('ps', ['-o', 'pid command', '--no-headers', '--ppid', parentPid]);`,
        // Shopify/cli packages/plugin-cloudflare/src/install-cloudflared.ts:85.
        `const { execFileSync } = require('child_process');
         function check(binTarget) { return execFileSync(binTarget, ['--version'], {encoding: 'utf8'}); }`,
        // okta/okta-signin-widget packages/@okta/pseudo-loc/pseudo-loc.js:12 —
        // a shell command, but assembled entirely from the script's own
        // literals and cwd.
        `const { execSync } = require('child_process');
         const pkg = process.cwd();
         const fromDir = '../i18n/src/properties/translations';
         const toDir = '../i18n/src/properties/';
         const copyCmd = \`mv \${fromDir}/** \${toDir} && rm -rf \${fromDir}\`;
         execSync(copyCmd, { cwd: pkg });`,
        // The guard's actual claim, isolated: a LITERAL command with no shell
        // cannot start a SECOND process. With `shell: false` the vector reaches
        // execve verbatim, so no metacharacter in `req.body.url` is
        // interpreted. The `{ shell: true }` counterpart in `invalid` below is
        // the same code with the shell put back, and it reports CWE-78.
        //
        // The tainted argv entry is still reported — as CWE-88, below — because
        // `git` parses its own options. The two claims are different and both
        // true; what makes this case `valid` here is the `--`, which ends
        // option parsing and closes the CWE-88 half.
        `const { spawn } = require('child_process');
         app.post('/clone', (req) => spawn('git', ['clone', '--', req.body.url]));`,
        // okta-signin-widget packages/@okta/pseudo-loc/pseudo-loc.js:12 — a
        // build script interpolating `process.cwd()` into a command. `process`
        // is a taint root for its DATA properties (`argv`, `env`), but its
        // METHODS return process metadata, not external input. Following the
        // receiver of `process.cwd()` reported the launch directory as
        // attacker-steerable.
        `const { execSync } = require('child_process');
         const pkg = process.cwd();
         const cmd = \`pseudo-loc generate --packageName \${pkg}\`;
         execSync(cmd, { cwd: pkg, stdio: 'inherit' });`,
        // A hole in the argv array is not an element to judge.
        `const { execFile } = require('child_process');
         execFile('git', ['clone', , 'origin'], cb);`,
        // Flag-proof by construction: the leading character is fixed by the
        // code, so no steering of the interpolation can produce an option.
        `const { execFile } = require('child_process');
         app.post('/c', (req) => execFile('git', ['clone', \`/srv/\${req.body.name}\`], cb));`,
        `const { execFile } = require('child_process');
         app.post('/c', (req) => execFile('git', ['clone', '/srv/' + req.body.name], cb));`,
        // Shopify/cli bin/run-command.js:10 — a wrapper forwarding its own
        // parameters. Whether that is safe is the caller's fact, not this
        // file's.
        `import {spawn} from 'child_process';
         export function runCommand(command, args) { return spawn(command, args, {stdio: 'inherit'}); }`,
        // ── The operator is not a remote attacker ──────────────────────────
        // Shopify/cli packages/plugin-cloudflare/src/install-cloudflared.ts:85,
        // verbatim down to the default parameters. `binTarget` really does
        // trace to `process.env` — `getBinPathTarget(env, …)` ← `install(env =
        // process.env)` — so the binding analysis was right and the verdict was
        // wrong. `SHOPIFY_CLI_CLOUDFLARED_PATH` is the documented override for
        // where the CLI finds its own binary; whoever can set it is already at
        // a shell and can run that binary directly. No shell, literal argv,
        // nothing crossed a boundary.
        //
        // Reverting `readsRemoteTaintSource` to `readsTaintSource` in
        // `commandIsSteerable` puts `childProcessCommandInjection` back here.
        `const { execFileSync } = require('child_process');
         function getBinPathTarget(env = process.env, platform = process.platform) {
           if (env.SHOPIFY_CLI_CLOUDFLARED_PATH) return env.SHOPIFY_CLI_CLOUDFLARED_PATH;
           return platform === 'win32' ? 'bin/cloudflared.exe' : 'bin/cloudflared';
         }
         export function install(env = process.env, platform = process.platform) {
           const binTarget = getBinPathTarget(env, platform);
           return execFileSync(binTarget, ['--version'], { encoding: 'utf8' }).split(' ');
         }`,
        // The same claim without the indirection, so the case survives any
        // change to how far the reader walks.
        `const { execFileSync } = require('child_process');
         execFileSync(process.env.CLOUDFLARED_PATH, ['--version']);`,
        // Shopify/cli bin/changeset.js:17 — a Node program re-invoking itself
        // and forwarding its own command line. `process.execPath` is the
        // interpreter already running this code, and `...args` is
        // `process.argv.slice(2)`: the operator's own words, handed to a
        // subprocess they could have called themselves. Argument injection
        // (CWE-88) needs a lever the caller does not already hold.
        //
        // Reverting `argumentInjectionSite` to `readsTaintSource` puts
        // `argumentInjection` back on the spread.
        `import {spawn} from 'node:child_process';
         import {fileURLToPath} from 'node:url';
         const args = process.argv.slice(2);
         const changesetBinPath = fileURLToPath(new URL('../bin.js', import.meta.url));
         spawn(process.execPath, [changesetBinPath, ...args], {stdio: 'inherit'});`,
        // burgee packages/burgee/src/pty-signal.test.ts:173 and
        // scripts/subpath-weight.ts:108 — `-e` puts a shell-like evaluator in
        // front of the argv, but the program text is a constant and
        // `process.execPath` / `process.pid` are fixed by the runtime, not
        // input. Swapping `process.execPath` for `'node'` was already silent.
        {
          name: 'process.execPath with -e and a constant program is not steerable',
          code: `import { spawnSync } from 'node:child_process';
                 const READ_EXPORTS = 'console.log(1)';
                 spawnSync(process.execPath, ['-e', READ_EXPORTS]);`,
        },
        {
          name: 'process.pid interpolated into a shell command is not steerable',
          code: `import { execSync } from 'node:child_process';
                 execSync(\`kill -0 \${process.pid}\`);`,
        },
      ],
      invalid: [
        // The shape CWE-78 is actually about: a shell, and a request steering
        // what it runs.
        {
          code: `const { exec } = require('child_process');
                 app.get('/ping', (req, res) => exec('ping -c 1 ' + req.query.host));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // Interpolation into a shell command, traced one hop through a binding.
        {
          code: `const { execSync } = require('child_process');
                 function run(req) {
                   const branch = req.body.branch;
                   return execSync(\`git checkout \${branch}\`);
                 }`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // FN GUARD: a literal command is NOT enough when the command is itself
        // a shell. Without the SHELL_BINARIES check the exemption above would
        // silence the most direct command injection in Node.
        {
          code: `const { spawn } = require('child_process');
                 app.post('/run', (req) => spawn('bash', ['-c', req.body.script]));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // ── CWE-88: argument injection, no shell required ──────────────────
        // benchmarks/corpus/CWE-088/vulnerable/git-ls-remote-arg-injection.js.
        // `shell: false` closes CWE-78 and leaves the callee's own option
        // parser wide open: `--upload-pack=touch /tmp/pwned` is read by git as
        // an option, not a repo URL, and runs a program. The rule declined to
        // judge this on the grounds that it could not name the binary — but the
        // binary is the literal it just matched.
        {
          code: `const { execFile } = require('child_process');
                 app.get('/refs', (req) => execFile('git', ['ls-remote', req.query.remote], cb));`,
          errors: [{ messageId: 'argumentInjection' }],
        },
        // benchmarks/corpus/CWE-088/vulnerable/tar-user-args.js — a spread of
        // request text straight into argv. Nothing here can prove what is in
        // the array, so it cannot be flag-proof.
        {
          code: `const { execFile } = require('child_process');
                 app.post('/x', (req) => execFile('tar', [...req.body.options.split(' '), req.body.file], cb));`,
          errors: [{ messageId: 'argumentInjection' }],
        },
        // FN GUARD: same for an eval flag under a non-shell binary.
        {
          code: `const { execFile } = require('child_process');
                 app.post('/run', (req) => execFile('node', ['-e', req.body.src], cb));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // FN GUARD: `shell: true` re-opens the shell on an otherwise safe call.
        {
          code: `const { spawn } = require('child_process');
                 app.post('/run', (req) => spawn('git', ['clone', req.body.url], { shell: true }));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // argv is attacker-namable input for a CLI.
        //
        // FN GUARD for the narrowing above: `process` is dropped ONLY on the
        // no-shell path, where the question is "can someone else pick the
        // binary / smuggle a flag". Spliced into a shell string it is code, and
        // `execSync` is always a shell. If the reader is swapped here too, this
        // goes quiet.
        {
          code: `const { execSync } = require('child_process');
                 execSync('rm -rf ' + process.argv[2]);`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // FN GUARD: argv[0] is the program itself. No shell does not save a
        // call whose binary a REQUEST names — the half of `commandIsSteerable`
        // that the `process.env` exemption above must not swallow.
        {
          code: `const { spawn } = require('child_process');
                 app.post('/run', (req) => spawn(req.body.cmd, ['--version']));`,
          // CWE-114, not CWE-78: `spawn` runs no shell, so there are no
          // metacharacters to interpret — the request simply names the program.
          // The old CWE-78 message advised "use spawn with {shell: false}",
          // which this line already does.
          errors: [{ messageId: 'untrustedProgram' }],
        },
      ],
    });
  });

  /**
   * Regression lock — the module binding is resolved, not name-matched.
   *
   * `moduleAliases` / `importedMethods` were flat name sets, so an inner binding that
   * reused the name kept the alias alive: `var foo = require('child_process')` at module
   * scope made a local `var foo = /hello/; foo.exec(str)` a child_process finding. That
   * is a case eslint-plugin-security's own corpus marks valid.
   *
   * The first attempt at this treated only an ImportBinding as legitimate, which broke
   * `const { execFile } = require('child_process')` — a Variable def — and silently
   * dropped both CWE-088 argument-injection fixtures. Both forms are covered here.
   */
  describe('binding resolution', () => {
    ruleTester.run('shadowing and binding forms', detectChildProcess, {
      valid: [
        // A RegExp shadowing the module alias.
        {
          code: `var foo = require('child_process');
                 app.get('/x', (req) => { var foo = /hello/; return foo.exec(req.query.q); });`,
        },
        // A local shadowing a directly-imported method.
        {
          code: `import { exec } from 'child_process';
                 app.get('/x', (req) => { const exec = /re/.exec; return exec(req.query.q); });`,
        },
        // A parameter of the same name is not the module.
        {
          code: `var cp = require('child_process');
                 function run (cp, req) { return cp.exec(req.query.q); }`,
        },
        // An import from an unrelated module that happens to export `exec`.
        {
          code: `import cp from 'some-runner';
                 app.get('/x', (req) => cp.exec(req.query.q));`,
        },
        // A `const` bound to something that is not a require call.
        {
          code: `const cp = getRunner();
                 app.get('/x', (req) => cp.exec(req.query.q));`,
        },
      ],
      invalid: [
        // require alias
        {
          code: `var cp = require('child_process');
                 app.get('/x', (req) => cp.exec(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // destructured require — the shape the first attempt broke, and the one both
        // CWE-088 corpus fixtures are written in.
        {
          code: `const { execFile } = require('child_process');
                 app.get('/x', (req) => execFile('git', ['ls-remote', req.query.remote]));`,
          errors: [{ messageId: 'argumentInjection' }],
        },
        // default import
        {
          code: `import cp from 'child_process';
                 app.get('/x', (req) => cp.exec(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // named import
        {
          code: `import { exec } from 'child_process';
                 app.get('/x', (req) => exec(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // chained straight off the require — no name to resolve
        {
          code: `app.get('/x', (req) => require('child_process').exec(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // node: prefix
        {
          code: `const cp = require('node:child_process');
                 app.get('/x', (req) => cp.exec(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // Aliased members. The LOCAL name is not the member name: `import { exec as run }`
        // binds `run`, so gating on `dangerousMethodsSet.has('run')` missed a real sink.
        {
          code: `import { exec as run } from 'child_process';
                 app.get('/x', (req) => run(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        {
          code: `const { exec: run } = require('child_process');
                 app.get('/x', (req) => run(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // ES2022 arbitrary module namespace name — the same member, quoted.
        {
          code: `import { 'exec' as run } from 'child_process';
                 app.get('/x', (req) => run(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
        // An implicit global: the scope analyser creates the variable with no
        // definition, so resolution falls through to the recorded alias set.
        {
          code: `cp = require('child_process');
                 app.get('/x', (req) => cp.exec(req.query.q));`,
          errors: [{ messageId: 'childProcessCommandInjection' }],
        },
      ],
    });
  });
});

/**
 * REGRESSION LOCK — TypeScript casts must not hide taint (shared provenance.ts).
 *
 * `req.query.url` is typed `string | string[] | ParsedQs | undefined` by Express,
 * so a TypeScript handler CANNOT concatenate it without `as string`. The shared
 * taint reader `makeReadsTaintSource` dispatched on `node.type` and fell through
 * to `default: return false` for `TSAsExpression`, so every rule built on it was
 * blind to the shape its TypeScript users must write.
 *
 * This case FAILS on the pre-fix provenance.ts.
 */
ruleTester.run('detect-child-process-ts-cast-taint', detectChildProcess, {
  valid: [
    'const { exec } = require("child_process"); exec("git status" as string);',
  ],
  invalid: [
    {
      code: 'const { exec } = require("child_process"); app.get("/r", (req, res) => { exec("git clone " + (req.query.url as string)); });',
      errors: [{ messageId: 'childProcessCommandInjection' }],
    },
  ],
});

/**
 * `taintSources` — the option no test had ever set, so the branch that swaps
 * the rule's taint roots shipped unexecuted.
 *
 * Isolating it takes care. `job.query.host` reports under the DEFAULTS, because
 * `query` is a request property in the shared taint reader whatever the
 * receiver is called — so a fixture built on `.query` would have proved
 * nothing about the roots. `job.hostname` has no such property evidence: the
 * root name is the only thing that can decide it, which is exactly the branch
 * under test.
 *
 * Each pair is the same source under the default and under the option, with
 * opposite verdicts. Both directions, because the option REPLACES the built-in
 * roots rather than extending them — the narrowing case is what pins that, and
 * it is the behaviour a reader must know before writing a config.
 */
ruleTester.run('detect-child-process — taintSources', detectChildProcess, {
  valid: [
    // CONTROL for widening: `job` is not a default root, and `hostname` is not
    // a request property, so there is no evidence and nothing is reported.
    "const cp = require('child_process'); cp.exec('ping -c 1 ' + job.hostname);",
    // NARROWING: a root list without `req` silences a case the defaults report.
    {
      code: "const cp = require('child_process'); cp.exec('ping -c 1 ' + req.hostname);",
      options: [{ taintSources: ['job'] }],
    },
  ],
  invalid: [
    // WIDENING: naming the queue payload as a root makes the identical first
    // valid case report. A job payload really is attacker-reachable whenever
    // the queue is fed from user input, which is why this option exists.
    {
      code: "const cp = require('child_process'); cp.exec('ping -c 1 ' + job.hostname);",
      options: [{ taintSources: ['job'] }],
      errors: [{ messageId: 'childProcessCommandInjection' }],
    },
    // CONTROL for narrowing: identical source, default roots.
    {
      code: "const cp = require('child_process'); cp.exec('ping -c 1 ' + req.hostname);",
      errors: [{ messageId: 'childProcessCommandInjection' }],
    },
  ],
});
