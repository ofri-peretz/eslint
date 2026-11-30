#!/usr/bin/env node
// format-on-edit — Claude Code PostToolUse hook on Edit|Write|MultiEdit. Canonical copy: burgee
// packages/hookset/claude/. `hookset init --claude` vendors it next to guard-bash.mjs.
//
// Anthropic's own example of a hook: format a file right after Claude edits it, so formatting
// drift is fixed where it is made instead of failing at commit or in CI. It runs the repo's own
// prettier (node_modules/.bin/prettier, never a download) on the one file the tool wrote, and only
// in a repo that formats with prettier: one with a prettier config, a .prettierignore, a "prettier"
// key in package.json, or a package.json script that runs `prettier --check`. A repo that only has
// prettier installed is left alone. Files outside the project and files prettier ignores are left
// alone too. It never blocks and prints nothing: a syntax error stays for the next check to report.
//
// HOOKSET_FORMAT=0 turns it off. `node format-on-edit.mjs --self-test` runs the cases at the bottom.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";

const CONFIGS = [
  ".prettierrc",
  ".prettierrc.json",
  ".prettierrc.json5",
  ".prettierrc.yaml",
  ".prettierrc.yml",
  ".prettierrc.toml",
  ".prettierrc.js",
  ".prettierrc.cjs",
  ".prettierrc.mjs",
  ".prettierrc.ts",
  "prettier.config.js",
  "prettier.config.cjs",
  "prettier.config.mjs",
  "prettier.config.ts",
  ".prettierignore",
];

/** Whether the repo formats with prettier, as opposed to merely having it installed. */
export function formatsWithPrettier(dir) {
  if (CONFIGS.some((name) => existsSync(join(dir, name)))) return true;
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  } catch {
    return false;
  }
  if (pkg.prettier !== undefined) return true;
  return Object.values(pkg.scripts ?? {}).some((s) => /\bprettier\b[^&|;]*\s(--check|-c|--list-different|-l)\b/.test(String(s)));
}

/** The file to format: the tool's file_path, when it lies inside the project. */
export function target(dir, input) {
  const file = input?.file_path;
  if (typeof file !== "string" || file === "") return null;
  const abs = resolve(dir, file);
  const rel = relative(dir, abs);
  return rel === "" || rel.startsWith("..") || isAbsolute(rel) ? null : abs;
}

/** The repo's own prettier bin, or null when it is not installed there. */
export function prettierBin(dir) {
  const bin = join(dir, "node_modules", ".bin", process.platform === "win32" ? "prettier.cmd" : "prettier");
  return existsSync(bin) ? bin : null;
}

function format(dir, bin, file) {
  const windows = process.platform === "win32";
  // A .cmd runs only through a shell on Windows, which splits an unquoted path at its spaces.
  const q = (s) => (windows ? `"${s}"` : s);
  spawnSync(q(bin), ["--write", "--ignore-unknown", "--log-level", "silent", q(file)], { cwd: dir, stdio: "ignore", timeout: 8000, shell: windows });
}

function selfTest() {
  const bad = [];
  const check = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  };
  const dir = mkdtempSync(join(tmpdir(), "format-on-edit-"));
  check("no package.json", formatsWithPrettier(dir), false);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ devDependencies: { prettier: "3" }, scripts: { fix: "prettier --write ." } }));
  check("installed and a write script only", formatsWithPrettier(dir), false);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { format: "prettier --check ." } }));
  check("a check script", formatsWithPrettier(dir), true);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { ci: "prettier . -c" } }));
  check("a -c script", formatsWithPrettier(dir), true);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { lint: "prettier --write . && eslint --check" } }));
  check("a check flag on another command", formatsWithPrettier(dir), false);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ prettier: "@acme/prettier" }));
  check("a prettier key", formatsWithPrettier(dir), true);
  writeFileSync(join(dir, "package.json"), "not json");
  check("bad package.json", formatsWithPrettier(dir), false);
  writeFileSync(join(dir, ".prettierignore"), "dist\n");
  check("a .prettierignore", formatsWithPrettier(dir), true);
  check("relative file", target(dir, { file_path: "src/a.ts" }), join(dir, "src/a.ts"));
  check("absolute file", target(dir, { file_path: join(dir, "a.md") }), join(dir, "a.md"));
  check("outside the project", target(dir, { file_path: join(dir, "..", "x.ts") }), null);
  check("the project itself", target(dir, { file_path: dir }), null);
  check("no file_path", target(dir, { notebook_path: "a.ipynb" }), null);
  check("empty file_path", target(dir, { file_path: "" }), null);
  check("no input", target(dir, undefined), null);
  check("no bin", prettierBin(dir), null);
  process.stdout.write(bad.length ? `${bad.join("\n")}\n${bad.length} failing\n` : "ok: 16 cases\n");
  process.exit(bad.length ? 1 : 0);
}

const isMain = Boolean(process.argv[1]) && import.meta.url.endsWith(`/${process.argv[1].split(/[\\/]/).pop()}`);
if (isMain && process.argv.includes("--self-test")) selfTest();
else if (isMain) {
  let raw = "";
  process.stdin.on("data", (d) => (raw += d));
  process.stdin.on("end", () => {
    let payload;
    try {
      payload = JSON.parse(raw) ?? {};
    } catch {
      process.exit(0);
    }
    if (process.env.HOOKSET_FORMAT === "0" || payload.hook_event_name !== "PostToolUse") process.exit(0);
    const dir = process.env.CLAUDE_PROJECT_DIR || payload.cwd || process.cwd();
    const file = target(dir, payload.tool_input);
    const bin = file && formatsWithPrettier(dir) ? prettierBin(dir) : null;
    if (bin && existsSync(file)) format(dir, bin, file);
  });
}
