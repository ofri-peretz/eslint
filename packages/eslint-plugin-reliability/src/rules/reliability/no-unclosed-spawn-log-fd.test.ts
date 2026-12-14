/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noUnclosedSpawnLogFd } from './no-unclosed-spawn-log-fd';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const err = [{ messageId: 'unclosedSpawnFd' as const }];

// Chorus-AIDLC/Chorus#658, before the fix: a detached daemon gets the log fd.
const chorusBefore = `
import { openSync } from 'node:fs';
import { spawn } from 'node:child_process';
export function startDaemon(logPath, args) {
  const out = openSync(logPath, 'a');
  const child = spawn(process.execPath, args, { detached: true, stdio: ['ignore', out, out] });
  child.unref();
  return child.pid;
}`;

// alchaincyf/huashu-chrome#24, before the fix: CommonJS, namespace imports.
const huashuBefore = `
const fs = require('fs');
const cp = require('child_process');
function launch(log) {
  const fd = fs.openSync(log, 'a');
  const child = cp.spawn('chrome', [], { detached: true, stdio: ['ignore', fd, fd] });
  child.unref();
}`;

ruleTester.run('no-unclosed-spawn-log-fd', noUnclosedSpawnLogFd, {
  valid: [
    {
      name: 'Chorus#658 after the fix: closed after spawn',
      code: chorusBefore
        .replace('child.unref();', 'child.unref();\n  closeSync(out);')
        .replace('{ openSync }', '{ openSync, closeSync }'),
    },
    {
      name: 'huashu#24 after the fix: fs.closeSync',
      code: huashuBefore.replace(
        'child.unref();',
        'child.unref();\n  fs.closeSync(fd);',
      ),
    },
    {
      name: 'closed in a finally',
      code: `import fs from 'fs'; import { spawn } from 'child_process';
        const fd = fs.openSync('a.log', 'a');
        try { spawn('x', [], { stdio: ['ignore', fd, fd] }); } finally { fs.closeSync(fd); }`,
    },
    {
      name: 'fd escapes: returned',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        function f() { const fd = openSync('a', 'a'); spawn('x', [], { stdio: ['ignore', fd] }); return fd; }`,
    },
    {
      name: 'fd escapes: stored on a property',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); spawn('x', [], { stdio: ['ignore', fd] }); this.fd = fd;`,
    },
    {
      name: 'fd escapes: passed to another function',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); spawn('x', [], { stdio: ['ignore', fd] }); track(fd);`,
    },
    {
      name: 'openSync not from fs',
      code: `import { openSync } from './my-fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); spawn('x', [], { stdio: ['ignore', fd] });`,
    },
    {
      name: 'spawn not from child_process',
      code: `import { openSync } from 'fs'; import { spawn } from 'cross-spawn-ish';
        const fd = openSync('a', 'a'); spawn('x', [], { stdio: ['ignore', fd] });`,
    },
    {
      name: 'fd not used in stdio',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); spawn('x', [], { stdio: 'inherit' });`,
    },
    {
      name: 'execFileSync is out of scope',
      code: `import { openSync } from 'fs'; import { execFileSync } from 'child_process';
        const fd = openSync('a', 'a'); execFileSync('x', [], { stdio: ['ignore', fd] });`,
    },
    {
      name: 'reassigned let',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        let fd = openSync('a', 'a'); spawn('x', [], { stdio: ['ignore', fd] }); fd = -1;`,
    },
    {
      name: 'exported fd',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        export const fd = openSync('a', 'a'); spawn('x', [], { stdio: ['ignore', fd] });`,
    },
    {
      name: 'fd in another options key',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); spawn('x', [], { env: [fd] });`,
    },
    {
      name: 'fd in the args array',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); spawn('x', [fd]);`,
    },
    {
      name: 'stdio nested deeper than the options',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); spawn('x', [], { o: { stdio: [fd] } });`,
    },
    {
      name: 'var declared twice',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        var fd = openSync('a', 'a'); var fd = openSync('b', 'a'); spawn('x', [], { stdio: [fd] });`,
    },
    {
      name: 'init is not a call',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = 3; spawn('x', [], { stdio: [fd] });`,
    },
    {
      name: 'init is another fs call',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = require('fs').readFileSync('a'); spawn('x', [], { stdio: [fd] });`,
    },
  ],
  invalid: [
    {
      name: 'negation and ternary test are inert',
      code: `import { openSync } from 'fs'; import { spawn } from 'child_process';
        const fd = openSync('a', 'a'); const ok = !fd; const n = fd ? 1 : 0;
        spawn('x', [], { stdio: ['ignore', fd] });`,
      errors: err,
    },
    { name: 'Chorus#658 before the fix', code: chorusBefore, errors: err },
    { name: 'huashu#24 before the fix', code: huashuBefore, errors: err },
    {
      name: 'default import fs, fork',
      code: `import fs from 'node:fs'; import { fork } from 'node:child_process';
        const log = fs.openSync('w.log', 'a'); fork('w.js', [], { stdio: ['ignore', log, log, 'ipc'] });`,
      errors: err,
    },
    {
      name: 'namespace import, spawnSync, inert comparison',
      code: `import * as fs from 'fs'; import * as cp from 'child_process';
        const fd = fs.openSync('a', 'a'); if (fd < 0) throw new Error('x');
        cp.spawnSync('x', [], { stdio: ['ignore', fd, 'pipe'] });`,
      errors: err,
    },
    {
      name: 'require(...) member chain',
      code: `const fd = require('fs').openSync('a', 'a');
        require('child_process').spawn('x', [], { stdio: ['ignore', fd] });`,
      errors: err,
    },
    {
      name: 'destructured require',
      code: `const { openSync } = require('node:fs'); const { spawn } = require('node:child_process');
        const out = openSync('a', 'a'); spawn('x', [], { detached: true, stdio: ['ignore', out, out] });`,
      errors: err,
    },
  ],
});
