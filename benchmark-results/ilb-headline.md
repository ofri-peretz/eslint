# ILB-Headline — one repo, one job, three stacks

> Time to lint **shadcn-ui** (`apps/**/*.{js,jsx,ts,tsx,mjs,cjs}`) from scratch with each stack's recommended preset. Median of 5 runs after a discarded warmup.

- **Generated**: 2026-12-08T00:34:29.809Z · **ESLint**: v9.39.4 · **oxlint**: 1.63.0 · **Node**: v24.22.3

```text
          Interlace (ESLint)  ███████████████████████ 2.39s
  Community plugins (ESLint)  ████████████████████████████████████████ 4.10s
             oxlint (native)  ████████████ 1.27s
```

| Stack                      | Cold (median) | Spread (min–max) | Warm (median) | Findings | Files |
| :------------------------- | ------------: | ---------------: | ------------: | -------: | ----: |
| Interlace (ESLint)         |         2.39s |      2.36s–2.42s |         1.09s |      694 |  3844 |
| Community plugins (ESLint) |         4.10s |      4.07s–4.16s |         1.23s |       19 |  3844 |
| oxlint (native)            |         1.27s |      1.27s–1.29s |         1.27s |    48516 |  3850 |

## How to read this

- **Same file set**: every stack lints the same explicit glob (`apps/**/*.{js,jsx,ts,tsx,mjs,cjs}`). ESLint-stack parity: **verified** (ours 3844 files, competitor 3844 files).
- **Different rule sets, same job.** Each stack runs its own recommended preset. A stack that runs fewer rules doing less work is not "faster" in a way you can use — read the findings column alongside the time.
- **oxlint is a native binary and will win on wall-clock.** That is the honest result, not a rounding error: it is a different engine class. The number that matters for an ESLint user is the ESLint-to-ESLint comparison.
- **Cold** = `--no-cache`. **Warm** = `--cache` against a primed cache file.
- **Median of 5**, first run discarded as warmup. Spread is shown so a noisy machine is visible rather than hidden.

Reproduce: `npm run ilb:headline -- --repo=shadcn-ui --repeat=5`
