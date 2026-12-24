/**
 * Whether `next build` prerenders the per-page docs routes (the page, its OG
 * image and its markdown twin: ~2400 of the site's ~2460 static pages).
 *
 * The axe scan (.github/workflows/a11y.yml) opens four routes, so its build
 * skips them and `next start` renders each one on first request, from the same
 * component and data. Every other build prerenders everything, and on the same
 * PR the `Build (n/4)` shard still does: a page that cannot prerender fails
 * there. Nothing else may set this; a11y-scope-lock.test.ts holds that.
 */
export const prerenderDocsPages = (): boolean =>
  process.env.DOCS_PRERENDER !== 'on-demand';
