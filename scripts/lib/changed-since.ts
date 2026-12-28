/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * What a change touched, so a check can redo only the work its diff can affect.
 * quality-full.yml passes no `--since` on `main`, so everything still runs there.
 *
 * Every function here fails loudly: a base that cannot be read throws, because
 * reading it as "nothing changed" would pass a check that looked at nothing.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const git = (args: string[], cwd: string): string =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf-8',
    maxBuffer: 64 * 1024 * 1024,
  });

/** Repo-relative paths that differ between `ref` and HEAD, deletions included. */
export function changedSince(ref: string, cwd: string): string[] {
  // --no-renames: a rename is a new path to check, and an old one that is gone.
  return git(['diff', '--name-only', '--no-renames', '-z', ref, 'HEAD'], cwd)
    .split('\0')
    .filter(Boolean);
}

/** Whether the lockfile installs a different version of `dep` than at `ref`. */
export function lockedVersionChanged(
  dep: string,
  ref: string,
  cwd: string,
): boolean {
  const version = (rev: string): string => {
    const lock = JSON.parse(git(['show', `${rev}:package-lock.json`], cwd)) as {
      packages: Record<string, { version?: string }>;
    };
    const found = lock.packages[`node_modules/${dep}`]?.version;
    if (found === undefined) throw new Error(`${dep} not in ${rev}'s lockfile`);
    return found;
  };
  return version(ref) !== version('HEAD');
}

/**
 * Whether the lockfile installs anything else than at `ref`. A release writes
 * its own packages' new versions there and moves no installed package.
 */
export function installsChanged(ref: string, cwd: string): boolean {
  const installed = (rev: string): string => {
    const lock = JSON.parse(git(['show', `${rev}:package-lock.json`], cwd)) as {
      packages: Record<string, unknown>;
    };
    return JSON.stringify(
      Object.entries(lock.packages).filter(([p]) =>
        p.includes('node_modules/'),
      ),
    );
  };
  return installed(ref) !== installed('HEAD');
}

/** The files a format check must read, or null when it must read them all. */
export function formatScope(
  changed: string[],
  formatterChanged: boolean,
): string[] | null {
  const everyFile =
    /(^|\/)(\.oxfmtrc\.jsonc?|\.editorconfig|\.gitignore)$|^\.agent\/format-drift-baseline\.json$|^scripts\/(check-format-drift|lib\/changed-since)\.ts$/;
  if (formatterChanged || changed.some((f) => everyFile.test(f))) return null;
  return changed.filter((f) =>
    /\.(ts|tsx|mts|cts|js|mjs|cjs|json|md)$/.test(f),
  );
}

/**
 * A lock's source with every script it imports or names by path, and theirs.
 * What a lock depends on is often named one import away.
 */
export function sourceWithImports(rel: string, root: string): string {
  const seen = new Map<string, string>();
  const visit = (file: string): void => {
    const found = [
      file,
      ...['.ts', '.mts', '.mjs'].map(
        (ext) => file.replace(/\.[cm]?js$/, '') + ext,
      ),
    ].find((f) => fs.statSync(f, { throwIfNoEntry: false })?.isFile());
    if (found === undefined || seen.has(found)) return;
    const src = fs.readFileSync(found, 'utf8');
    seen.set(found, src);
    for (const [, name] of src.matchAll(/['"`](\.{1,2}\/[^'"`\n]+)['"`]/g))
      visit(path.resolve(path.dirname(found), name));
    for (const [, name] of src.matchAll(
      /['"`]((?:scripts|benchmarks)\/[^'"`\n]+\.[cm]?[jt]s)['"`]/g,
    ))
      visit(path.join(root, name));
  };
  visit(path.join(root, rel));
  return [...seen.values()].join('\n');
}

/** File names that say nothing on their own: their folder is the name. */
const GENERIC = /^(action|index|meta|package|AGENTS|CHANGELOG|README|SKILL)$/;

/** Folders every package has: only their parent tells which one is meant. */
const GENERIC_DIR = /^(docs|lib|meta|rules|scripts|src|tests|__tests__)$/;

/** Whether the text names this folder, a generic one together with its parent. */
function namesFolder(text: string, dir: string): boolean {
  const base = path.posix.basename(dir);
  if (!GENERIC_DIR.test(base)) return text.includes(base);
  const parent = path.posix.basename(path.posix.dirname(dir));
  // A top-level folder counts where the path ends with it: `join(ROOT, 'docs')`.
  return parent === '.'
    ? text.includes(`'${base}')`)
    : text.includes(`${parent}/${base}`) ||
        text.includes(`'${parent}', '${base}'`);
}

/** Whether the text names this file, or its folder when its name is generic. */
function namesFile(text: string, file: string): boolean {
  const { name, dir } = path.posix.parse(file);
  return GENERIC.test(name) && dir !== ''
    ? namesFolder(text, dir)
    : text.includes(name);
}

/**
 * Whether a lock's proof must run again: the lock, a file it breaks, a file it
 * names, the installed packages or the prover itself changed. A lock that lists
 * a directory reads files it never names, so a change beside a file it breaks,
 * or in a folder it names, reaches it too.
 * ponytail: a listing that reaches further, or inside an imported script, is not
 * seen: counting those reran 48 of 81 proofs on the median pull request, not 27.
 * The lock tests themselves run on every pull request, and `main` runs every
 * proof on each push.
 */
export function proofAffected(
  lock: { rel: string; src: string; imports: string; subjects: string[] },
  changed: string[],
  installsMoved = true,
): boolean {
  const lists = /readdir|globSync|ls-files|ls-tree/.test(lock.src);
  const listed = (file: string): boolean => {
    const dir = path.posix.dirname(file);
    return (
      lock.subjects.some((s) => path.posix.dirname(s) === dir) ||
      (dir !== '.' && namesFolder(lock.src, dir))
    );
  };
  return changed.some(
    (f) =>
      f === lock.rel ||
      lock.subjects.includes(f) ||
      (lists && listed(f)) ||
      // By name, not path: a lock may import `../name.js` or join the segments.
      namesFile(lock.imports, f) ||
      (installsMoved && f === 'package-lock.json') ||
      /^scripts\/(prove-locks\.mts$|lib\/|__tests__\/vitest\.config)/.test(f),
  );
}

/** Say on the pull request what a scoped check did and what it skipped. */
export function report(message: string): void {
  console.log(
    process.env.GITHUB_ACTIONS === 'true'
      ? `::notice::${message}`
      : `\n  ${message}`,
  );
}
