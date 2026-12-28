/**
 * Every name a built package exports to `require` must also reach
 * `import { name }`, on the LOWEST Node its `engines.node` admits.
 *
 * Node finds a CommonJS module's named exports by scanning its text, and the
 * scanner changed: before Node 24.15 (all of 22.x included) it is
 * cjs-module-lexer, which drops a name defined by a getter it does not
 * recognise; from 24.15 it is merve, which keeps it. From 2026-12-14 nine
 * published plugins lost their named rule exports on the older scanner, while
 * CI, on the .nvmrc Node, saw every one of them. So this never probes with the
 * Node that runs it.
 *
 * Reads `dist/`, so build first. The `/oxlint` shims and the oxlint-plugin-*
 * aliases over them are left out: `export = plugin` hands over one object and
 * names nothing on any Node.
 */
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';
import semver from 'semver';

const ROOT = resolve(import.meta.dirname, '..');
const PACKAGES = join(ROOT, 'packages');

/** Runs on the floor Node, so it is plain CommonJS that Node 18 can parse. */
const PROBE = `
const { pathToFileURL } = require('node:url');
(async () => {
  const bad = [];
  for (const file of process.argv.slice(1)) {
    try {
      const wanted = Object.keys(require(file)).filter((k) => k !== 'default');
      const esm = await import(pathToFileURL(file).href);
      const missing = wanted.filter((k) => !(k in esm));
      if (missing.length) bad.push(file + ': import misses ' + missing.join(', '));
    } catch (error) {
      bad.push(file + ': ' + error.message);
    }
  }
  process.stdout.write(JSON.stringify({ node: process.versions.node, bad }));
})();`;

/** Every CommonJS file under dist/ that `exports` names. */
function entries(exportsField: unknown): string[] {
  if (typeof exportsField === 'string')
    return /^\.\/dist\/.*(?<!\/oxlint)\.js$/.test(exportsField)
      ? [exportsField]
      : [];
  return Object.values(exportsField ?? {}).flatMap(entries);
}

const filesByFloor = new Map<string, string[]>();
for (const dir of readdirSync(PACKAGES).sort()) {
  const manifest = join(PACKAGES, dir, 'package.json');
  if (!existsSync(manifest)) continue;
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  if (pkg.type === 'module' || !pkg.engines?.node) continue;
  const files = [...new Set(entries(pkg.exports))]
    .map((file) => join(PACKAGES, dir, file))
    .filter((file) => existsSync(file));
  if (files.length === 0) continue;
  const floor = semver.minVersion(pkg.engines.node)!.version;
  filesByFloor.set(floor, [...(filesByFloor.get(floor) ?? []), ...files]);
}

// A CI build shard may own no CommonJS package; verify:runtime-deps already
// fails when a package that shard did own has no dist/.
if (
  filesByFloor.size === 0 &&
  !existsSync(join(ROOT, '.ci-built-packages.json'))
) {
  console.error('check-esm-named-exports: nothing is built, nothing checked.');
  process.exit(1);
}

const results = await Promise.all(
  [...filesByFloor].map(async ([floor, files]) => {
    const { stdout } = await promisify(execFile)(
      'npx',
      ['--yes', `--package=node@${floor}`, '--', 'node', '-e', PROBE, ...files],
      { cwd: ROOT },
    );
    const { node, bad } = JSON.parse(stdout) as { node: string; bad: string[] };
    if (node !== floor) bad.push(`probe ran on Node ${node}, not ${floor}`);
    console.log(
      `Node ${floor}: ${files.length} entries, ${bad.length} failing`,
    );
    return bad;
  }),
);

const bad = results.flat();
for (const line of bad) console.error(`  ${line.replace(`${ROOT}/`, '')}`);
process.exitCode = bad.length > 0 ? 1 : 0;
