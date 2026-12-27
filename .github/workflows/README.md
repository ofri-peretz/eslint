# `.github/workflows/` — CI / CD

Every GitHub Actions workflow for this repo. Triggered by PRs, pushes to `main`, manual dispatch, or (where applicable) cron.

> **Cron policy:** scheduled triggers across this repo are commented out by default for **quota conservation** (see commit `7fed8416`). Re-enable selectively only when the value justifies the minutes.
>
> **Lint:** all workflows are checked by `actionlint` via `npm run lint:workflows`.

## Gates (block PRs / releases)

| Workflow | What it gates |
| :--- | :--- |
| [`quality.yml`](./quality.yml) | Test, lint, typecheck across all packages — the main PR gate |
| [`release.yml`](./release.yml) | Per-package release pipeline (npm Trusted Publishing / OIDC for every package; no npm token) |
| [`release-hygiene.yml`](./release-hygiene.yml) | Pre-release sanity (changelog completeness, version alignment) |
| [`changesets-pr.yml`](./changesets-pr.yml) | Changesets PR creation |
| [`docs.yml`](./docs.yml) | Docs governance (link integrity, structure validation) |
| [`quality.yml` → Detection Recall](./quality.yml) | Every CWE in `benchmarks/corpus/` must still detect what it used to (`scripts/recall-gate.ts`) — the counterpart to the precision scan in `scripts/corpus-scan.ts` |
| [`replz-compare.yml`](./replz-compare.yml) | Differential: every rule over `benchmarks/corpus/` through the PR's base and head; any finding that appears, disappears or moves fails unless approved in `.sdlc/replz/compare.yaml` |

## Benchmark / quality measurement

| Workflow | What it produces |
| :--- | :--- |
| [`benchmark.yml`](./benchmark.yml) | ILB regression gate — fails PRs that regress any benchmark above the threshold |
| [`eslint-version-matrix.yml`](./eslint-version-matrix.yml) | Runs ILB-Arena + ILB-Juliet across **ESLint v8 / v9 / v10** matrix per [`../../docs/ESLINT_VERSION_SUPPORT.md`](../../docs/ESLINT_VERSION_SUPPORT.md) |
| [`node-version-matrix.yml`](./node-version-matrix.yml) | Nightly node-lane unit tests on **Node 22.13.0 and 26** — the `engines.node` floor and the newest LTS — plus **Node 20.19.0** for eslint-plugin-import-next, eslint-plugin-react-features and the devkit; PRs run 24 ([ADR 0010](../../docs/adr/0010-published-packages-require-node-22-13.md), [ADR 0013](../../docs/adr/0013-import-next-runs-on-node-20-19.md), [ADR 0014](../../docs/adr/0014-react-features-runs-on-node-20-19.md)) |
| [`oxlint-parity.yml`](./oxlint-parity.yml) | Oxlint shim parity check |
| [`sdk-compatibility.yml`](./sdk-compatibility.yml) | Weekly check against latest published SDK versions per [`../../docs/SDK_COMPATIBILITY_OVERVIEW.md`](../../docs/SDK_COMPATIBILITY_OVERVIEW.md) |

## Maintenance / scheduled

| Workflow | Cadence |
| :--- | :--- |
| [`docs-data.yml`](./docs-data.yml) | Refreshes derived docs data (rule tables, plugin stats) |
| [`check-links.yml`](./check-links.yml) | Markdown link integrity sweep |
| [`eslint-version-stats.yml`](./eslint-version-stats.yml) | Manual refresh of npm download share by ESLint major (drives [`../../docs/ESLINT_VERSION_SUPPORT.md`](../../docs/ESLINT_VERSION_SUPPORT.md)). Run via `gh workflow run eslint-version-stats.yml -f open_pr=true` to auto-PR drift |

## Security & supply chain

| Workflow | Purpose |
| :--- | :--- |
| [`codeql.yml`](./codeql.yml) | GitHub CodeQL static analysis |
| [`scorecard.yml`](./scorecard.yml) | OSSF Scorecard — supply-chain security score |
| [`ringosec.yml`](./ringosec.yml) | Ringo scan of the JS and TS code on each PR; warnings only, never fails on a finding |
| [`ringosec-fix.yml`](./ringosec-fix.yml) | Weekly dependency fix by Ringo, dry run: prints the PR it would open |
| [`codecov.yml`](./codecov.yml) | Coverage upload to Codecov |
| [`dependabot-automerge.yml`](./dependabot-automerge.yml) | Arms auto-merge on a Dependabot PR only when every update is a patch/minor and none is a `direct:production` npm dependency (GitHub Actions bumps allowed). Never checks out PR code |

## Conventions

- **Filename:** lowercase, kebab-case, `.yml`.
- **Top-of-file docstring:** explain *what the workflow does and why*, not just the trigger. The version-matrix and SDK-compat files are good templates.
- **Permissions:** start with `contents: read`, add only what's needed.
- **Concurrency:** group + cancel-in-progress for PR-triggered workflows (avoids burning minutes on superseded commits).
- **Editing pattern:** see [`../.cursor/commands/workflow-maintenance.md`](../.cursor/commands/workflow-maintenance.md) for the full checklist.
