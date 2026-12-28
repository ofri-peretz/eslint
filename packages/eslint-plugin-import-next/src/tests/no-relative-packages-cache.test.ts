import { Linter } from 'eslint';
import * as fs from 'node:fs';
import { expect, it, vi } from 'vitest';

import { noRelativePackages } from '../rules/no-relative-packages';

vi.mock('node:fs');

it('looks for each package.json once, however many directories sit below it', () => {
  const looked: string[] = [];
  vi.mocked(fs.existsSync).mockImplementation((file) => {
    looked.push(String(file));
    return (
      file === '/repo/pkg-a/package.json' || file === '/repo/pkg-b/package.json'
    );
  });
  vi.mocked(fs.readFileSync).mockImplementation((file) =>
    JSON.stringify({
      name: String(file).includes('pkg-a') ? 'pkg-a' : 'pkg-b',
    }),
  );

  const linter = new Linter({ cwd: '/repo' });
  const report = (dir: string) =>
    linter
      .verify(
        "import '../../../pkg-b/src/index';",
        [
          {
            plugins: { x: { rules: { r: noRelativePackages as never } } },
            rules: { 'x/r': 'error' },
          },
        ],
        `/repo/pkg-a/src/${dir}/file.js`,
      )
      .map((message) => message.ruleId);

  // Sibling directories share every parent; each still gets its own finding.
  expect(['one', 'two', 'three'].map(report)).toEqual([
    ['x/r'],
    ['x/r'],
    ['x/r'],
  ]);

  const packageFiles = looked.filter((file) => file.endsWith('package.json'));
  expect(packageFiles).toContain('/repo/pkg-a/package.json');
  expect(packageFiles).toHaveLength(new Set(packageFiles).size);
});
