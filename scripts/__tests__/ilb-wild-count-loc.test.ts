/**
 * ILB-Wild counts lines in files cloned from third-party repos. Their names
 * once went into a shell string, so a file named `$(...)` ran as a command.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { countLoc } from '../ilb-wild';

describe('countLoc', () => {
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ilb-count-loc-'));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('runs nothing from a file name that holds a shell command', () => {
    const marker = path.join(dir, 'ran');
    vi.stubEnv('ILB_MARKER', marker);
    const file = path.join(dir, 'a$(touch $ILB_MARKER).js');
    fs.writeFileSync(file, 'one\ntwo\n');

    expect(countLoc([file])).toBe(2);
    expect(fs.existsSync(marker)).toBe(false);
  });

  it('adds up every file and skips one it cannot read', () => {
    const files = Array.from({ length: 201 }, (_, i) =>
      path.join(dir, `${i}.js`),
    );
    for (const f of files) fs.writeFileSync(f, 'x\n');
    expect(countLoc([...files, path.join(dir, 'missing.js')])).toBe(201);
  });
});
