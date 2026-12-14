import { describe, expect, it } from 'vitest';
import {
  checkMemoryIndex,
  MAX_LINE_CHARS,
  MAX_LINES,
} from '../check-memory-index';

const line = (n: number) => `- [note ${n}](note_${n}.md) — hook`;
const index = (count: number) =>
  Array.from({ length: count }, (_, i) => line(i)).join('\n') + '\n';

describe('check-memory-index (agent-memory-earns-its-place, criterion 2)', () => {
  it('passes an index at exactly the limits', () => {
    const lines = index(MAX_LINES - 1) + 'x'.repeat(MAX_LINE_CHARS) + '\n';
    expect(checkMemoryIndex(lines)).toEqual([]);
  });

  it('fails on a planted 151st line', () => {
    const problems = checkMemoryIndex(index(MAX_LINES + 1));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^151 lines, over 150/);
  });

  it('fails on a 151-character entry and names its line', () => {
    const problems = checkMemoryIndex(
      index(3) + 'x'.repeat(MAX_LINE_CHARS + 1) + '\n',
    );
    expect(problems).toEqual([expect.stringMatching(/^line 4 is 151 chars/)]);
  });
});
