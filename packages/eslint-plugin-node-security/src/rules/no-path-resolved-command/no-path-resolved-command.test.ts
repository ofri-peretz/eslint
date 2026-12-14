/**
 * Tests for no-path-resolved-command (CWE-426)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noPathResolvedCommand } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-path-resolved-command', () => {
  ruleTester.run('no-path-resolved-command', noPathResolvedCommand, {
    valid: [
      {
        name: 'an absolute path',
        code: "import { spawn } from 'child_process'; spawn('/usr/bin/git', ['status']);",
      },
      {
        name: 'a relative path with a directory',
        code: "import { execFile } from 'child_process'; execFile('./bin/tool', []);",
      },
      {
        name: 'a Windows path',
        code: "import { spawnSync } from 'child_process'; spawnSync('C:\\\\tools\\\\git.exe');",
      },
      {
        name: 'process.execPath is not a literal',
        code: "import { spawn } from 'child_process'; spawn(process.execPath, ['a.js']);",
      },
      {
        name: 'an unresolved variable is silence',
        code: "import { spawn } from 'child_process'; spawn(bin, []);",
      },
      {
        name: 'an empty command names nothing',
        code: "import { spawn } from 'child_process'; spawn('');",
      },
      {
        name: 'exec with an absolute program',
        code: "import { exec } from 'child_process'; exec('/usr/bin/git status');",
      },
      {
        name: 'exec with a quoted or expanded first word',
        code: "import { exec } from 'child_process'; exec('\"git\" status'); exec('$GIT status'); exec('FOO=1 git status');",
      },
      {
        name: 'a blank shell line',
        code: "import { exec } from 'child_process'; exec('   ');",
      },
      {
        name: 'exec whose first word continues after an interpolation',
        code: 'import { exec } from "child_process"; exec(`git${suffix} status`);',
      },
      {
        name: 'exec whose command is entirely interpolated',
        code: 'import { exec } from "child_process"; exec(`${cmd} status`);',
      },
      {
        name: 'fork runs a module path, not a PATH program',
        code: "import { fork } from 'child_process'; fork('worker.js');",
      },
      {
        name: 'no arguments',
        code: "import { spawn } from 'child_process'; spawn();",
      },
      {
        name: 'a local spawn that is not child_process',
        code: "const spawn = (c) => c; spawn('git');",
      },
      {
        name: 'a spawn from another module',
        code: "import { spawn } from 'cross-spawn'; spawn('git');",
      },
      {
        name: 'another child_process function',
        code: "import cp from 'child_process'; cp.execSync.name; cp.kill('git');",
      },
    ],
    invalid: [
      {
        name: 'spawn of a bare name',
        code: "import { spawn } from 'child_process'; spawn('git', ['status']);",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'spawnSync',
        code: "import { spawnSync } from 'child_process'; spawnSync('node', ['-v']);",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'execFile',
        code: "import { execFile } from 'child_process'; execFile('openssl', ['version'], cb);",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'execFileSync',
        code: "import { execFileSync } from 'child_process'; execFileSync('ls');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'exec reads the first word of the shell line',
        code: "import { exec } from 'child_process'; exec('git status', cb);",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'execSync with a lone program',
        code: "import { execSync } from 'child_process'; execSync('whoami');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'exec with a template whose first word is static',
        code: 'import { exec } from "child_process"; exec(`git log ${ref}`);',
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'a const-held command',
        code: "import { spawn } from 'child_process'; const BIN = 'git'; spawn(BIN, []);",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'renamed import',
        code: "import { spawn as run } from 'node:child_process'; run('git');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'namespace import',
        code: "import * as cp from 'child_process'; cp.spawn('git');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'required whole module',
        code: "const cp = require('child_process'); cp.execFileSync('git');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'destructured require with a node: specifier',
        code: "const { spawn } = require('node:child_process'); spawn('git');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'bracket access',
        code: "import cp from 'child_process'; cp['spawn']('git');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
    ],
  });
});
