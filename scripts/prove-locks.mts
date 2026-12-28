#!/usr/bin/env -S npx tsx
/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * prove-locks — break the thing, and check the lock notices.
 *
 * ## Why this exists
 *
 * This repository's working agreement says a fix is not done until a check
 * would have caught it, "and the check must be proven to fail on the unfixed
 * state". That proof has been a manual step: write the lock, revert the fix by
 * hand, watch it go red, put it back. Nothing recorded that it happened, and
 * nothing re-checks it later.
 *
 * Three locks written in a single day were GREEN WHILE ASSERTING NOTHING:
 *
 *   a lock on a CLI flag matched the comment that explained the flag, so
 *   deleting the flag left it passing
 *
 *   a lock on a README link matched an unrelated OG-image anchor pointing at
 *   the same URL, so both logos could point anywhere and it stayed green
 *
 *   a lock read a run artefact CI never regenerates, so it silently graded an
 *   envelope from months earlier
 *
 * Only the third was catchable by inspection — the other two passed every
 * shape-based check you could write, because the assertion was real and simply
 * matched the wrong thing. The one method that catches all three is to break
 * the subject and confirm the lock fails.
 *
 * ## The contract
 *
 * A lock declares its own proof in its doc comment, one JSON object per line:
 *
 *   @provenBy {"file":"path/to/subject","find":"exact text","replace":""}
 *
 * `find` must appear exactly once in `file` — an ambiguous mutation proves
 * nothing about which occurrence mattered. The runner applies it, runs that
 * lock alone, and requires a NON-ZERO exit. Then it restores the file.
 *
 * ## What a failure means
 *
 *   unproven   the lock declares no mutation. It may be fine; nobody has
 *              shown it. Tracked in the baseline, shrink-only.
 *   VACUOUS    the mutation applied and the lock still passed. This is the
 *              finding — the lock does not guard what it claims to.
 *   broken     the mutation could not be applied (text moved or is ambiguous).
 *              The proof is stale and says nothing until it is repaired.
 *
 *   npx tsx scripts/prove-locks.mts
 *   npx tsx scripts/prove-locks.mts --file scripts/__tests__/foo.lock.test.ts
 *   npx tsx scripts/prove-locks.mts --update   # bank a shrunken baseline
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { copyCheckout, type Copy } from './lib/checkout-copy.js';
import {
  changedSince,
  installsChanged,
  proofAffected,
  report,
  sourceWithImports,
} from './lib/changed-since.js';
import { readFlag, scopedUpdate } from './lib/prover-args.js';
import { createTextFileExclusive, openTextFile } from './lib/text-file.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
// Relative, so it names the same place in the checkout and in every copy of it.
const LOCK_DIR = path.join('scripts', '__tests__');
const BASELINE = path.join(ROOT, '.agent', 'lock-proof-baseline.json');
const CONFIG = path.join(LOCK_DIR, 'vitest.config.mts');
const VITEST = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');

const UPDATE = process.argv.includes('--update');
const ONLY = readFlag(process.argv, '--file');
/**
 * `--since=<ref>`: break only the locks the diff can affect (a pull request).
 * Every declaration is still checked against its subject. Null: break them all.
 */
const SINCE = readFlag(process.argv, '--since');
const CHANGED = SINCE === undefined ? null : changedSince(SINCE, ROOT);
const INSTALLS_MOVED = SINCE === undefined || installsChanged(SINCE, ROOT);
let reused = 0;

if (scopedUpdate(process.argv)) {
  console.error(
    '  \u26d4 --update rewrites the entire baseline and cannot be scoped.\n' +
      '     Drop --file and run every lock.',
  );
  process.exit(1);
}

type Proof = { file: string; find: string; replace: string };
type Lock = { rel: string; src: string; proofs: Proof[] };

/** Every lock test under scripts/__tests__, with whatever proofs it declares. */
function locks(): Lock[] {
  const out: Lock[] = [];
  for (const name of fs.readdirSync(path.join(ROOT, LOCK_DIR)).sort()) {
    if (!/lock.*\.test\.ts$/.test(name)) continue;
    const rel = path.posix.join('scripts/__tests__', name);
    if (ONLY !== undefined && !rel.endsWith(ONLY.replace(/^\.\//, '')))
      continue;
    const src = fs.readFileSync(path.join(ROOT, LOCK_DIR, name), 'utf8');
    const proofs: Proof[] = [];
    for (const m of src.matchAll(/@provenBy\s+(\{.*\})\s*$/gm)) {
      try {
        proofs.push(JSON.parse(m[1]) as Proof);
      } catch {
        // A malformed declaration is reported as a broken proof below, not
        // silently skipped — a proof nobody can parse is worse than none.
        proofs.push({ file: '', find: m[1], replace: '' });
      }
    }
    out.push({ rel, src, proofs });
  }
  return out;
}

/**
 * Run lock files in one checkout. Null when they all PASS, else what vitest printed.
 *
 * With the config `npm run test:scripts` uses, so a lock that is green there is
 * red here only because its subject broke. Without it, a lock that imports a
 * plugin gets its dist, missing or stale here: red before anything broke, so "proven".
 *
 * Vitest is started directly, not through npx, and stops at the first red test, since one
 * is all a proof needs: this runs once per proof, in a job every PR waits for.
 */
function locksFailure(root: string, rels: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [VITEST, 'run', '--bail', '1', '--config', CONFIG, ...rels],
      {
        cwd: root,
        env: { ...process.env, CI: '1' },
        maxBuffer: Number.POSITIVE_INFINITY,
      },
      (error, stdout, stderr) =>
        resolve(error === null ? null : `${stdout}\n${stderr}`),
    );
  });
}

type Result = {
  rel: string;
  status: 'proven' | 'VACUOUS' | 'broken' | 'unproven';
  detail?: string;
};

/** Why a declaration cannot be applied, or null when it can. */
function unapplicable(proof: Proof): string | null {
  const subject =
    proof.file === ''
      ? null
      : openTextFile(path.join(ROOT, proof.file), 'read');
  const text = subject?.text ?? null;
  subject?.close();
  if (text === null)
    return `subject not found: ${proof.file || '(unparseable @provenBy)'}`;
  const hits = text.split(proof.find).length - 1;
  return hits === 1
    ? null
    : `\`find\` matches ${hits}x in ${proof.file} (must be exactly 1)`;
}

/** Break each subject of one lock in `root`; the lock must fail every time. */
async function prove(root: string, lock: Lock): Promise<Result> {
  for (const proof of lock.proofs) {
    // One descriptor for the read, the break and the restore: the file that is
    // put back is the file that was read, even if the path moves meanwhile.
    const subject = openTextFile(path.join(root, proof.file), 'edit');
    const original = subject.text ?? '';
    let stillPassing: boolean;
    try {
      subject.replace(original.replace(proof.find, proof.replace));
      stillPassing = (await locksFailure(root, [lock.rel])) === null;
    } finally {
      // ALWAYS put the file back: the next lock runs in this checkout too.
      subject.replace(original);
      subject.close();
    }
    if (stillPassing)
      return {
        rel: lock.rel,
        status: 'VACUOUS',
        detail: `broke ${proof.file} and the lock still passed`,
      };
  }
  return { rel: lock.rel, status: 'proven' };
}

const results: Result[] = [];
const toProve: Lock[] = [];

for (const lock of locks()) {
  if (lock.proofs.length === 0) {
    results.push({ rel: lock.rel, status: 'unproven' });
    continue;
  }
  const affected =
    CHANGED === null ||
    proofAffected(
      {
        ...lock,
        imports: sourceWithImports(lock.rel, ROOT),
        subjects: lock.proofs.map((p) => p.file),
      },
      CHANGED,
      INSTALLS_MOVED,
    );
  if (!affected) reused += 1;

  const detail = lock.proofs.map(unapplicable).find((d) => d !== null);
  if (detail !== undefined)
    results.push({ rel: lock.rel, status: 'broken', detail: detail ?? '' });
  else if (affected) toProve.push(lock);
  else results.push({ rel: lock.rel, status: 'proven' });
}

/*
 * Proofs run side by side, each worker in its own copy of the checkout: a lock
 * that reads a file another proof has just broken goes red for the wrong reason
 * and counts as proven. One worker uses the checkout itself, as `--file` does.
 *
 * Only in CI: on a Mac, making and removing the copies takes longer than the
 * proofs they speed up (every new file is scanned).
 */
const workers = process.env.CI
  ? Math.min(os.availableParallelism(), Math.ceil(toProve.length / 4))
  : 1;
const copies: Copy[] = [];
try {
  if (workers > 1)
    for (let i = 0; i < workers; i += 1) copies.push(copyCheckout(ROOT));
  const roots = copies.length > 0 ? copies.map((c) => c.root) : [ROOT];
  // A lock that is red in a copy with nothing broken would "prove" anything.
  // The copies are identical, so one of them answers for all.
  const failure =
    copies.length > 0
      ? await locksFailure(
          roots[0],
          toProve.map((l) => l.rel),
        )
      : null;
  if (failure !== null)
    throw new Error(
      `a lock fails in a copy of the checkout with nothing broken:\n${failure}\n` +
        'Run `npm run test:scripts`, and make the lock independent of where it runs.',
    );
  const queue = [...toProve];
  await Promise.all(
    roots.map(async (root) => {
      for (let lock = queue.shift(); lock; lock = queue.shift())
        results.push(await prove(root, lock));
    }),
  );
} finally {
  for (const copy of copies) copy.remove();
}
results.sort((a, b) => (a.rel < b.rel ? -1 : 1));

const by = (s: string) => results.filter((r) => r.status === s);
const vacuous = by('VACUOUS');
const broken = by('broken');
const unproven = by('unproven');
const proven = by('proven');

console.log(`\n  ${results.length} lock(s) under scripts/__tests__\n`);
if (CHANGED !== null) {
  const declared = results.filter((r) => r.status !== 'unproven').length;
  report(
    `Lock proofs: broke ${declared - reused} lock(s) this change can affect; ` +
      `${reused} unchanged since their proof on main.`,
  );
}
console.log(
  `    proven to fail when broken   ${String(proven.length).padStart(4)}`,
);
console.log(
  `    no proof declared            ${String(unproven.length).padStart(4)}`,
);
console.log(
  `    proof stale / unapplicable   ${String(broken.length).padStart(4)}`,
);
console.log(
  `    VACUOUS                      ${String(vacuous.length).padStart(4)}`,
);

for (const v of vacuous) {
  console.error(`\n  ⛔ ${v.rel}\n     ${v.detail}`);
  console.error(
    '     The lock passed with its subject broken, so it is not guarding it.',
  );
}
for (const b of broken) {
  console.error(`\n  ⚠️  ${b.rel}\n     ${b.detail}`);
}

/*
 * The ratchet. `unproven` is debt: shrink-only, never allowed to grow, which
 * makes a NEW lock arrive with a proof without demanding all 61 at once.
 */
type Baseline = { command: string; note: string; unproven: string[] };
// Opened once, read now and — under --update — rewritten below through the
// same descriptor, so the baseline that is compared is the one that is replaced.
const baselineFile = openTextFile(BASELINE, UPDATE ? 'edit' : 'read');
const previous: Baseline =
  baselineFile.text === null
    ? { command: '', note: '', unproven: [] }
    : (JSON.parse(baselineFile.text) as Baseline);

/** Rewrite the baseline that was read, or create it if there was none. */
function writeBaseline(text: string): void {
  if (baselineFile.text !== null) {
    baselineFile.replace(text);
    baselineFile.close();
    return;
  }
  fs.mkdirSync(path.dirname(BASELINE), { recursive: true });
  if (!createTextFileExclusive(BASELINE, text)) {
    throw new Error(
      `${path.relative(ROOT, BASELINE)} appeared while prove-locks ran; re-run.`,
    );
  }
}

const now = unproven.map((u) => u.rel).sort();
const known = new Set(previous.unproven ?? []);
const added = ONLY === undefined ? now.filter((r) => !known.has(r)) : [];
const fixed =
  ONLY === undefined ? [...known].filter((r) => !now.includes(r)) : [];

if (UPDATE && added.length > 0) {
  /*
   * Shrink-only in both modes. Without this, `--update` is the escape hatch
   * that banks an unproven new lock, and the check that follows accepts it.
   */
  console.error(
    `\n  ⛔ --update refuses to bank ${added.length} new unproven lock(s):\n` +
      added.map((a) => `     ${a}`).join('\n') +
      '\n\n  The baseline only shrinks. Declare their @provenBy proofs first.',
  );
  process.exit(1);
} else if (UPDATE) {
  writeBaseline(
    `${JSON.stringify(
      {
        command: 'npx tsx scripts/prove-locks.mts --update',
        note:
          'Lock tests with no @provenBy declaration. Shrink-only: a new lock ' +
          'must arrive with a proof that it fails when its subject breaks. ' +
          'See scripts/prove-locks.mts.',
        unproven: now,
      },
      null,
      2,
    )}\n`,
  );
  console.log(
    `\n  baseline written: ${previous.unproven.length} → ${now.length}`,
  );
} else if (added.length > 0) {
  console.error(
    `\n  ⛔ ${added.length} lock(s) added with no @provenBy proof:\n` +
      added.map((a) => `     ${a}`).join('\n') +
      '\n\n  A lock nobody has broken is a lock nobody has tested. Declare the' +
      '\n  mutation that must make it fail:' +
      '\n\n     @provenBy {"file":"<subject>","find":"<exact text>","replace":""}',
  );
} else if (fixed.length > 0) {
  console.log(
    `\n  ✓ ${fixed.length} lock(s) gained a proof — run with --update to bank it.`,
  );
}

process.exit(
  vacuous.length > 0 || broken.length > 0 || added.length > 0 ? 1 : 0,
);
