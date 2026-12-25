/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * side-by-side.ts — run the shell commands on stdin, one per line, a few at a
 * time. Every command runs even after one fails, each one's output stays in one
 * piece, and the exit code is 1 when any failed.
 *
 *   node scripts/side-by-side.ts <<'EOF'
 *   npm run lint:md
 *   npm run a && npm run b     # b needs what a wrote
 *   EOF
 *
 * List the slowest first: the last one to start decides when the job ends.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';

const commands = readFileSync(0, 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line !== '' && !line.startsWith('#'));
if (commands.length === 0) {
  console.error('side-by-side: no commands on stdin, so nothing was checked');
  process.exit(1);
}

type Result = { command: string; ok: boolean; seconds: string };

function run(command: string): Promise<Result> {
  const started = Date.now();
  return new Promise((done) => {
    const child = spawn(command, {
      shell: '/bin/bash',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const output: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => output.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => output.push(chunk));
    const finish = (ok: boolean, note = '') => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      const text = Buffer.concat(output).toString('utf8').trimEnd() + note;
      // A failure is printed unfolded, so it is the first thing a reader sees.
      console.log(
        ok
          ? `::group::✅ ${command} (${seconds}s)\n${text}\n::endgroup::`
          : `❌ ${command} (${seconds}s)\n${text}\n::error title=Failed check::${command}`,
      );
      done({ command, ok, seconds });
    };
    child.on('error', (error) => finish(false, `\n${error.message}`));
    child.on('close', (code, signal) =>
      finish(code === 0, signal ? `\nkilled by ${signal}` : ''),
    );
  });
}

const queue = [...commands];
const results: Result[] = [];
await Promise.all(
  Array.from({ length: availableParallelism() }, async () => {
    for (let next = queue.shift(); next; next = queue.shift())
      results.push(await run(next));
  }),
);

const failed = results.filter((r) => !r.ok);
if (process.env['GITHUB_STEP_SUMMARY'])
  appendFileSync(
    process.env['GITHUB_STEP_SUMMARY'],
    [
      '| Check | Result | Seconds |',
      '| --- | --- | --- |',
      ...results.map(
        (r) => `| \`${r.command}\` | ${r.ok ? '✅' : '❌'} | ${r.seconds} |`,
      ),
      '',
    ].join('\n'),
  );
console.log(`\n${results.length - failed.length} of ${results.length} passed`);
for (const r of failed) console.log(`  failed: ${r.command}`);
process.exitCode = failed.length > 0 ? 1 : 0;
