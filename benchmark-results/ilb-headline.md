# ILB-Headline — one repo, one job, three stacks

> Time to lint **shadcn-ui** (`apps/**/*.{js,jsx,ts,tsx,mjs,cjs}`) from scratch with each stack's recommended preset. Median of 5 runs after a discarded warmup.

- **Generated**: 2026-12-28T21:23:59.378Z · **ESLint**: v9.39.4 · **oxlint**: 1.63.0 · **Node**: v24.24.0

```text
          Interlace (ESLint)  ██████████████████████ 1.35s
  Community plugins (ESLint)  ████████████████████████████████████████ 2.48s
             oxlint (native)  █████████████ 828ms
```

| Stack                      | Cold (median) | Spread (min–max) | Warm (median) | Findings | Files |
| :------------------------- | ------------: | ---------------: | ------------: | -------: | ----: |
| Interlace (ESLint)         |         1.35s |      1.31s–1.47s |         696ms |      694 |  3844 |
| Community plugins (ESLint) |         2.48s |      2.32s–2.54s |         743ms |       19 |  3844 |
| oxlint (native)            |         828ms |      791ms–835ms |         796ms |    48516 |  3850 |

## How to read this

- **Same file set**: every stack lints the same explicit glob (`apps/**/*.{js,jsx,ts,tsx,mjs,cjs}`). ESLint-stack parity: **verified** (ours 3844 files, competitor 3844 files).
- **Different rule sets, same job.** Each stack runs its own recommended preset. A stack that runs fewer rules doing less work is not "faster" in a way you can use — read the findings column alongside the time.
- **oxlint is a native binary and will win on wall-clock.** That is the honest result, not a rounding error: it is a different engine class. The number that matters for an ESLint user is the ESLint-to-ESLint comparison.
- **Cold** = `--no-cache`. **Warm** = `--cache` against a primed cache file.
- **Median of 5**, first run discarded as warmup. Spread is shown so a noisy machine is visible rather than hidden.

Reproduce: `npm run ilb:headline -- --repo=shadcn-ui --repeat=5`
