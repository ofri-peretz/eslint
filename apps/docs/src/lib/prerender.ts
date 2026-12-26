/**
 * Whether `next build` prerenders the per-page docs routes (the page, its OG
 * image and its markdown twin: ~2400 of the site's ~2460 static pages).
 *
 * The axe scan (.github/workflows/a11y.yml) opens four routes, so its build
 * skips them and `next start` renders each one on first request, from the same
 * component and data. The `Build (n/4)` shard skips them too when a pull request
 * rebuilds only some packages (scripts/ci-build.mts). Main and the deploy
 * prerender everything: a page that cannot prerender fails main's build, which
 * opens an issue. Nothing else may set this; three-minute-jobs-lock.test.ts
 * holds that.
 */
export const prerenderDocsPages = (): boolean =>
  process.env.DOCS_PRERENDER !== 'on-demand';
