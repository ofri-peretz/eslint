import { describe, expect, it } from 'vitest';
import { evaluate } from '../control-bands';
import type { BandConfig } from '../control-bands';
import { worstGrowth } from '../measure-package-footprint.mts';

const pkg = (
  version: string,
  unpackedBytes: number,
  loadMs: number | null,
) => ({ version, unpackedBytes, loadMs });

describe('worstGrowth', () => {
  const prev = {
    a: pkg('1.0.0', 100_000, 10),
    b: pkg('1.0.0', 500_000, 20),
    c: pkg('1.0.0', 50_000, 5),
  };

  it('names the package with the largest jump among new versions', () => {
    const cur = {
      a: pkg('1.1.0', 150_000, 30),
      b: pkg('1.1.0', 520_000, 21),
      c: pkg('1.0.0', 500_000, 50),
    };
    expect(worstGrowth(prev, cur)).toEqual({
      sizeGrowthPct: 50,
      sizePackage: 'a',
      loadGrowthPct: 200,
      loadPackage: 'a',
    });
  });

  it('ignores an unchanged version, a tiny delta, and a first sighting', () => {
    const cur = {
      a: pkg('1.0.0', 900_000, 90),
      c: pkg('1.1.0', 60_000, 8),
      d: pkg('1.0.0', 1, 1),
    };
    expect(worstGrowth(prev, cur)).toEqual({
      sizeGrowthPct: 0,
      sizePackage: null,
      loadGrowthPct: 0,
      loadPackage: null,
    });
  });
});

describe('fixed-limit band', () => {
  const cfg: BandConfig = {
    id: 'package-size-jump',
    description: 'x',
    collector: 'benchmark-json',
    window: 1,
    minPoints: 1,
    worse: 'higher',
    limit: 15,
  };

  it('breaches past the limit and escalates (not the 1σ log tier)', () => {
    expect(evaluate(cfg, [{ date: '2026-12-14', value: 40 }])?.tier).toBe(
      'limit',
    );
  });

  it('stays quiet at or under the limit, even after a flat history', () => {
    expect(
      evaluate(cfg, [
        { date: '2026-12-07', value: 0 },
        { date: '2026-12-14', value: 15 },
      ]),
    ).toBeNull();
  });
});
