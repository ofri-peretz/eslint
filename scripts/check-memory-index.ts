#!/usr/bin/env -S npx tsx

/**
 * check-memory-index.ts — fails when an agent-memory index (`MEMORY.md`) passes
 * the size it can be loaded at whole. Claude Code reads only the first 200 lines
 * of it every session, and silently drops the rest; the limits here leave headroom
 * so the index never reaches that cut without someone noticing.
 *
 * Intent: docs/intents/2026-11-25-agent-memory-earns-its-place (criterion 2).
 *
 * Usage: tsx scripts/check-memory-index.ts <path/to/MEMORY.md>
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const MAX_LINES = 150;
export const MAX_LINE_CHARS = 150;

/** One message per breach; empty means the index fits. */
export function checkMemoryIndex(text: string): string[] {
  const lines = text.replace(/\n$/, '').split('\n');
  const problems: string[] = [];
  if (lines.length > MAX_LINES) {
    problems.push(
      `${lines.length} lines, over ${MAX_LINES}: move detail into the memory files and keep one pointer line each`,
    );
  }
  lines.forEach((line, i) => {
    // ponytail: counts UTF-16 units, close enough for a headroom limit
    if (line.length > MAX_LINE_CHARS) {
      problems.push(
        `line ${i + 1} is ${line.length} chars, over ${MAX_LINE_CHARS}: shorten the hook or split the line`,
      );
    }
  });
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const path = process.argv[2];
  if (!path) {
    console.error(
      'usage: tsx scripts/check-memory-index.ts <path/to/MEMORY.md>',
    );
    process.exit(2);
  }
  const problems = checkMemoryIndex(readFileSync(path, 'utf-8'));
  for (const p of problems) console.error(`${path}: ${p}`);
  process.exit(problems.length ? 1 : 0);
}
