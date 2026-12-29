# eslint-plugin-react-a11y

All notable changes to `eslint-plugin-react-a11y` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 3.3.0

### Minor Changes

- **✨ Feature** — Add `no-layout-table`, `no-headerless-table`, `no-broken-header-reference` and `no-conflicting-link-text` (in `recommended` and `wcag-a`). `alt-text` no longer accepts `<object>` inner content that does not render or is hidden.

## 3.2.1

### Patch Changes

- **🐛 Fix** — no longer declares `react` as optional `peerDependencies`

  No source file ever imported it; the rules match the library by the import specifier in the linted code, so nothing needs installing. The entries only made npm warn on a version mismatch. The supported ranges are now listed in the README under "Supported library versions". Nothing changes at lint time. If you installed the plugin next to this library and relied on npm's peer warning, that warning is gone.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.0`

## 3.2.0

### Minor Changes

- **✨ Feature** — register three deprecated jsx-a11y rules as no-ops

  `accessible-emoji`, `label-has-for` and `no-onchange`, which eslint-plugin-jsx-a11y 6.10.2 still exports as deprecated, are now registered, so a config or disable comment naming one no longer throws "Could not find rule". Each is `meta.deprecated: true` and reports nothing; `label-has-for` is `replacedBy: ['label-has-associated-control']`. Upstream's option schemas are accepted. No preset enables them, and `configs.strict` skips deprecated rules.

### Patch Changes

- **🐛 Fix** — a package whose `package.json` does not parse now resolves to `null` inside the oxc-free fallback resolver instead of throwing out of it. eslint-plugin-react-a11y only corrects a schema comment on its deprecated stubs.
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.3.0`

## 3.1.1

### Patch Changes

- **🐛 Fix** — a `<label htmlFor>` under the same fragment names the control

  `control-has-associated-label` and `no-missing-aria-labels` looked for a matching `<label htmlFor>` only under the nearest JSX element root, so `<><label htmlFor="x">Name</label><input id="x" /></>` reported the input as unlabelled. A fragment now counts as the tree root too. A label with a different `htmlFor`, or with no content, still reports.

- **🐛 Fix** — scope skips custom components, as jsx-a11y does

  `scope` reported every JSX tag that was not `th`, so `<TableCell component="th" scope="row">` in a MUI app was a false positive (three of three hits on binwiederhier/ntfy). It now checks DOM elements only, as eslint-plugin-jsx-a11y 6.10.2 does (`scope.js:40-44`). A component counts only when `settings['jsx-a11y'].components` or `polymorphicPropName` / `polymorphicAllowList` map it to an element: `<Foo scope>` with `Foo: 'div'` still reports, `<TableHeader scope>` with `TableHeader: 'th'` does not.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.2.0`

## 3.1.0

### Minor Changes

- **✨ Feature** — eslint-plugin-jsx-a11y's own preset options load, `flatConfigs`, README migration notes

  The option objects in eslint-plugin-jsx-a11y 6.10.2's `recommended` and `strict` presets (`src/index.js`) used to
  throw "Unexpected property" when enabled. They load now, under a `jsx-a11y` plugin key or this plugin's own.

  Honoured, and tested with cases ported from upstream's test files:

  - `alt-text`: `elements` (a kind left out is not checked) and the `input[type="image"]` key (merged with `inputImage`).
    A component listed for `input[type="image"]` or `inputImage` is now checked whatever its `type`, as in jsx-a11y; it
    used to need `type="image"`.
  - `mouse-events-have-key-events`: `hoverInHandlers` and `hoverOutHandlers`.
  - `no-static-element-interactions`: `allowExpressionValues`.
  - `no-noninteractive-element-interactions`: element keys (`body`, `iframe`, `img`, ...) list handlers allowed on that
    element. Role-named keys such as `alert` and `dialog` are accepted and, as upstream, match nothing.
  - `control-has-associated-label`: `depth` accepts 0 and above, clamped to 25.

  Accepted and not read: `control-has-associated-label` `includeRoles`. jsx-a11y 6.10.2 declares no such key in the
  rule schema and reads it nowhere, so it changes no result there either.

  Every preset now sets `languageOptions.parserOptions.ecmaFeatures.jsx` and a config `name`, and `flatConfigs.recommended`
  and `flatConfigs.strict` are exported as aliases of `configs.recommended` and `configs.strict`.

  README: `react-a11y/img-requires-alt` is `alt-text`, the stray CWE-252 cell on `alt-text` is gone, and a "Migrating from
  eslint-plugin-jsx-a11y" section states what is and is not compatible. Still not done: `aria-proptypes`, the deprecated
  `accessible-emoji`, `label-has-for` and `no-onchange`, and `settings['jsx-a11y']`.

## 3.0.10

### Patch Changes

- **🐛 Fix** — `no-missing-aria-labels` accepts a button or link whose text is a JSX expression

  `<button>{_('Open')}</button>`, `<button>{t('save')}</button>`, `<a>{label ?? 'Back'}</a>` and a template literal with
  an expression are named by their children at runtime. Any expression child now counts as text, as in
  eslint-plugin-jsx-a11y, except one proven to render nothing: `undefined`, `null`, `void 0`, a boolean, a blank string,
  an element, or a conditional or logical expression of those. That was most of the 485 hits on readest/readest.
  `role-supports-aria-props` accepts `aria-posinset`, `aria-setsize` and `aria-expanded` on role `tab` (aria-query).

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.1.2`

## 3.0.9

### Patch Changes

- **🐛 Fix** — `no-missing-aria-labels`: no longer reports `<button><img alt="Save" /></button>`. An intrinsic `<img>` or `<area>` with a non-empty (or dynamic) `alt` names its parent, as `control-has-associated-label` already agreed. An empty or missing `alt`, `aria-hidden`, and a hidden wrapper still report.

## 3.0.8

### Patch Changes

- **🐛 Fix** — an empty descendant and a ternary between text literals in accessible-name checks

  - `control-has-associated-label` and `no-missing-aria-labels` no longer treat
    an empty intrinsic descendant (`<label><span /></label>`) as label content —
    a `<span>` with nothing inside gives a screen reader nothing to announce. A
    custom component descendant still counts, since its render output isn't
    visible here.
  - `no-missing-aria-labels` now also recognizes a ternary between two
    text-like expressions (`{on ? "Turn off" : "Turn on"}`) as text content,
    closing a gap in the prior fix for text-like expression children.

## 3.0.7

### Patch Changes

- **🐛 Fix** — Fix false positives found linting popular React packages.

  - `no-missing-aria-labels`: an `aria-hidden="true"` control is not in the accessibility tree and needs no name; a `<button>` is named by text in a descendant element (`<button><span>Sign in</span></button>`), unless that element is `aria-hidden`; and a control whose `id` equals the `htmlFor` of a `<label>` with content in the same JSX tree is named, whether the value is a static string or the same template literal written twice. A label with no content, a different template, a label in a nested function, and a `<select>` with only options still report.
  - `control-has-associated-label`: the same `id` / `htmlFor` naming is recognised.

## 3.0.6

### Patch Changes

- **🐛 Fix** — false positives in react-a11y label/anchor rules and react-features prop/runtime rules

  - `control-has-associated-label` no longer reports a hidden input
    (`<input type="hidden">`) or any control with a spread attribute
    (`<input {...props} />`), whose label the call site cannot see.
  - `no-missing-aria-labels` no longer reports a spread-prop input for the
    same reason.
  - `label-has-associated-control` no longer reports a spread-prop label
    (`<label {...props} />`).
  - `anchor-has-content` and `control-has-associated-label` no longer report
    an element passed as a render-prop/`asChild` value
    (`<Button render={<a href="/docs" />}>`), which is not rendered as
    written.
  - `no-is-prefix-prop` (R8) no longer reports `isXxx: boolean` fields on a
    plain data interface/type alias that is never a component's props —
    only a type whose own name ends in `Props`.
  - `react-in-jsx-scope` now also reads `settings.react.runtime: 'automatic'`
    as a project-wide opt-out, not only a per-file `@jsxRuntime automatic`
    comment.

## 3.0.5

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 3.0.4

### Patch Changes

- **🐛 Fix** — click-events-have-key-events no longer reports onClick on a custom component

  `<Button onClick={go}>` was reported even though `Button` is a component, not a DOM element — it may already render a native `<button>` and be keyboard-operable, and there is no way to see that from the call site. The rule now only checks intrinsic (lower-case) elements, matching upstream `jsx-a11y/click-events-have-key-events`.

## 3.0.3

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

## 3.0.2

### Patch Changes

- **📚 Docs** — npm descriptions lead with what people search for

  Each description now opens with the search phrase, such as "ESLint NestJS security rules — …" instead of "ESLint plugin for NestJS security — …". npm search ranks that opening phrase above download counts, so the old wording kept these packages out of the results for searches like "eslint security". The oxlint-plugin-* aliases open the same way, with "Oxlint". No rule or code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.4`

## 3.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.1`

## 3.0.0

### Major Changes

- **💥 Breaking** — requires Node 22.13 or later; Node 18 and 20 are end-of-life

  `engines.node` is now `>=22.13.0` (was `>=18.0.0`). Node 22.13, 24 and 26 are the versions tested. Stay on the previous major if you cannot leave Node 18 or 20 yet.

  ## Migration

  Run your linter on Node 22.13 or later, or pin the previous major until you can:

  ```sh
  # Before: any Node 18+
  node --version   # v20.x
  # After: Node 22.13+ (24 and 26 are also tested)
  nvm install 22 && nvm use 22   # or 24, or 26
  ```

  Nothing in your ESLint or oxlint config changes.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.0`

## 2.6.1

### Patch Changes

- **🐛 Fix** — rules read every static spelling of a value, honour their documented options, and follow WAI-ARIA 1.2 / HTML-AAM, found by fidelity models for all 37 rules.

  - Static values in braces are read: `tabIndex={1}`, `role={"button"}`, ``alt={`Photo of x`}``, `flag ? "x" : "x"` are judged like the plain string (tabindex-no-positive, aria-role, role-has-required-aria-props, role-supports-aria-props, prefer-tag-over-role, no-redundant-roles, no-interactive-element-to-noninteractive-role, no-noninteractive-element-to-interactive-role, no-noninteractive-tabindex, no-aria-hidden-on-focusable, img-redundant-alt, anchor-is-valid, lang, anchor-ambiguous-text, autocomplete-valid). A value the file cannot see is never a finding: `lang={locale}`, `title={t}`, `htmlFor={id}`, `kind={k}`, `muted={m}` no longer report.
  - React spellings and HTML spellings: autocomplete-valid checks React's `autoComplete` (it only read lowercase `autocomplete`, so it never ran on React code); `tabindex`, `accesskey`, `autofocus` are read too.
  - Options that were ignored now work: aria-role and no-autofocus `ignoreNonDOM`, anchor-is-valid `aspects` and `specialLink`, no-noninteractive-tabindex `allowExpressionValues`, interactive-supports-focus `tabbable` (roles, not tags). img-redundant-alt `words` and `components` add to the defaults instead of replacing them.
  - Values that render nothing are nothing: `alt={undefined}` is a missing alt; `autoFocus={false}`, `accessKey=""` are not findings; `{undefined}`, whitespace and `aria-hidden` children are not heading/anchor content; a muted `<video>` needs no captions; `kind="Captions"` is captions.
  - WAI-ARIA / HTML-AAM: `aria-description` and the 1.3 braille properties are valid; DPUB-ARIA `doc-*` and Graphics-ARIA roles are valid roles; slider requires only `aria-valuenow`, scrollbar `aria-controls` + `aria-valuenow`; `<input>` takes its implicit role from `type`; h1-h6 are headings; `<a>` without `href` is not a link or focusable; `div`/`span` are generic, not non-interactive; `picture`, `noscript`, `template`, `slot` take no ARIA; disabled / `type="hidden"` / `tabIndex={-1}` controls are not focusable.
  - interactive-supports-focus is corrected: it reports an element with an interactive role and a handler that cannot take focus (it skipped exactly those, and reported role-less elements instead).
  - label-has-associated-control reports a label with no text; a dynamic `htmlFor` associates. control-has-associated-label and label-has-associated-control search nested content to the schema's maximum depth by default.

  New spellings are read on intrinsic elements only. On a component, whose prop may never reach the DOM as written, findings stay where they were (the plain string spelling), and a component with an interactive role keeps its click-events-have-key-events exemption.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.21.5`

## 2.6.0

### Minor Changes

- **✨ Feature** — every rule runs natively on oxlint and Vite+, published as `oxlint-plugin-<name>` too

  - **`oxlint-plugin-<name>`**: each plugin now has an oxlint-native twin on npm,
    for installs from oxlint or Vite+ (`lint.jsPlugins: ['oxlint-plugin-<name>']`
    in `vite.config.ts`). It re-exports the same rules under the same
    `<name>/<rule>` IDs, at the same version, and does not install ESLint.
  - **`createOnce`**: 457 of 473 rule definitions are written in oxlint's
    `createOnce` shape, with per-file state reset in `before()`. ESLint runs the
    same rule object through a `create` the devkit derives from it, so ESLint
    behaviour is unchanged: every existing test passes, and oxlint parity on the
    benchmark corpus stays at 100% (3,932 shared findings, none on one engine
    only). The remaining 16 are listed, with reasons, in
    `.agent/create-rule-allowlist.json`.
  - **`meta.interop.runtimes`**: every rule now states where it is known to
    behave identically. `['eslint', 'oxlint']` means its own test suite passes
    on oxlint's RuleTester as well as ESLint's, and the tests enforce that on
    every run; type-aware rules stay `['eslint']`. The ESLint-only rules and the
    reason for each are listed in `docs/oxlint-runtimes.md`.

### Patch Changes

- **🐛 Fix** — ESLint is now an optional peer, so oxlint and Vite+ installs stop pulling it in

  npm 7+ installs a required peer automatically. Every plugin, and the shared
  devkit, declared `eslint` as a required peer, so installing a plugin for
  oxlint or Vite+ installed ESLint as well. Measured 2026-10-25:
  `npm i eslint-plugin-postgresql-security` added 79 packages, eslint@10.13.0
  among them; with the peer skipped it added 2. The peer is now marked
  optional. npm still checks the version range whenever ESLint is installed,
  so ESLint users see no change.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.21.0`

## 2.5.3

### Patch Changes

- **🐛 Fix** — `ignoreInTests` now skips `.test`/`.spec` files with `.mjs`, `.cjs`, `.mts` and `.cts` extensions.

  Eight rules matched test files with `/\.(test|spec)\.(ts|tsx|js|jsx)$/`, so a
  `foo.test.cjs` or `foo.spec.mts` was linted as production code despite
  `ignoreInTests` defaulting to `true`. They now use `/\.(test|spec)\.[cm]?[jt]sx?$/`,
  the pattern reliability adopted in #1080: `no-commented-code`, `no-silent-errors`,
  `no-missing-error-context`, `no-external-api-calls-in-utils`,
  `no-missing-aria-labels`, `no-keyboard-inaccessible-elements`,
  `no-unnecessary-rerenders` and `react-render-optimization`.

## 2.5.2

### Patch Changes

- **🐛 Fix** — The README logo now links to the plugin's own documentation.

  Every plugin README opens with the Interlace logo, and it linked to the
  site root — so the most obvious thing to click on the npm page dropped
  the reader on a landing page and left them looking for the plugin they
  were already reading about. Both the header and footer logos now point
  at that plugin's docs page.

  The oxlint and ESLint logos still link to oxc.rs and eslint.org, which
  is where those belong.

  No rule behaviour changes.

## 2.5.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 2.5.0

### Minor Changes

- **✨ Feature** — **🐛 Fix** — a template literal is a string, in 82 rules that disagreed

  A rule that matched `require('child_process')` did not match
  ``require(`child_process`)``. A rule that matched `res.headers['x-api-key']`
  did not match ``res.headers[`x-api-key`]``. Nothing about the two spellings
  differs at runtime, and no consumer chose one on purpose — which is exactly
  why the miss was invisible: the rule looked correct in its own tests, because
  its tests were written in the same spelling as its implementation.

  Rules across these plugins now read a static string wherever the value is
  statically known: a plain literal, a template literal with no substitutions,
  and a concatenation of either. The same pass fixed computed member access, so
  `o['foo']` is read wherever `o.foo` was.

  **These rules now report on code they previously stayed quiet on.** That is
  the point — the missed spelling was a false negative, not an exemption — but
  a codebase written with backticks may see new findings on upgrade.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 2.4.0

### Minor Changes

- **🐛 Fix** — `prefer-tag-over-role` stops reporting on `<svg role="img">` and on components

  A census of all 31 findings on the pinned corpus found **31 false positives**
  and no true ones.

  **23 were `<svg role="img">`** — the recommended pattern, not a violation. An
  inline SVG needs an explicit `role="img"` and an accessible name for assistive
  technology to announce it as a single graphic rather than walking its shapes,
  and it cannot become `<img>` without moving to an external file and giving up
  `currentColor`, styling and animation.

  **8 were custom components** — MUI `<Box>`, `<MuiLink>`, `<LinkMui>`. The rule
  cannot know what DOM element a component renders; in MUI that intent is
  expressed as `component="img"`, which is invisible here. Advising `<img>`
  instead of someone's component is advice about a name, not about the DOM that
  ships.

  The rule keeps its actual job: `<div role="img">` and `<span role="link">`
  still report, and the svg exemption is specific to `role="img"` —
  `<svg role="link">` still reports.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.3`

## 2.3.1

### Patch Changes

- **🐛 Fix** — point `meta.docs.url` at documentation that exists ([#683](https://github.com/ofri-peretz/eslint/pull/683))

  `meta.docs.url` is what ESLint hands to editors, CLI output and SARIF, so a wrong
  value is a dead "see docs" link in every consumer's IDE. It was wrong for 319 of
  478 rules, all pointing at `packages/eslint-plugin/` — a package that does not
  exist in this repo.

  `withCanonicalDocsUrls` already existed to fix this, but `docsUrlFor` hardcoded
  the `/docs/security/` path segment, so it could not express the nine quality
  plugins and rollout had stalled at three of twenty-six. The category is now
  derived per plugin, and every documented plugin stamps its rules on export.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.2`

## 2.3.0

### Minor Changes

- [#610](https://github.com/ofri-peretz/eslint/pull/610) [`3854526`](https://github.com/ofri-peretz/eslint/commit/38545268c6028267787a1cb7c0a7e065babad99c) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Accessibility rules cite WCAG, not CWE.

  Every rule in this plugin declared `cwe: 'CWE-252'`. CWE-252 is "Unchecked
  Return Value" — a security weakness about ignoring what a function returns.
  It has nothing to do with a missing `alt` attribute, and CWE has no
  accessibility entries at all, because it is a taxonomy of _security_
  weaknesses.

  The claim was not cosmetic. `formatLLMMessage` enriches from the CWE, so a
  developer with an image missing alt text was shown:

  ```
  ♿ CWE-252 OWASP:A10-Mishandling CVSS:5.3 | Image missing alt text | CRITICAL
  ```

  Four assertions, all false, and two of them contradicting each other in the
  same line — CVSS 5.3 is the MEDIUM band while the label reads CRITICAL. A
  third disagreed with `meta.docs.cvss`, which said 9.5. That string reaches the
  docs site, SARIF output and any consumer's security dashboard.

  Now:

  ```
  ♿ WCAG 1.1.1 | Image missing alt text | HIGH
  ```

  All **37** rules now declare a criterion, up from the 21 that carried the bad
  CWE. The extra 16 had no standards metadata at all while their docs named one —
  found by the reverse half of the lock, which is the half that catches stale
  metadata. Each criterion comes from that rule's own `docs/rules/*.md`, which
  named the right standard the whole time — the machine-readable metadata simply
  disagreed with the prose beside it. A lock now keeps the two in step, in both
  directions.

  `CRITICAL` is gone from this plugin. It belongs to the security severity
  vocabulary, where it means stop shipping; a WCAG Level A failure is serious and
  `HIGH` says so without borrowing a word that means something else.

  `@interlace/eslint-devkit` gains `wcag` on `meta.docs` and on the message
  options, rendered in the standards prefix where CWE would go. No behaviour
  changes for rules that do not set it.

### Patch Changes

- Updated dependencies [[`3854526`](https://github.com/ofri-peretz/eslint/commit/38545268c6028267787a1cb7c0a7e065babad99c), [`16bae7b`](https://github.com/ofri-peretz/eslint/commit/16bae7ba0451ed19757231be60b8ed88abb35d9e), [`5e0e029`](https://github.com/ofri-peretz/eslint/commit/5e0e029acc7ad5877c915d56bea5f4f707983fe6), [`d81469f`](https://github.com/ofri-peretz/eslint/commit/d81469fa2921043b44b1f042e23cb9148ae72c04), [`a22fd9b`](https://github.com/ofri-peretz/eslint/commit/a22fd9b7755f3988739f9d67a7c209b77836612a), [`6f9124e`](https://github.com/ofri-peretz/eslint/commit/6f9124e5e29a7cf7c5e0dde3127bcf219c1538d7)]:
  - @interlace/eslint-devkit@1.17.0

## 2.2.0

### Minor Changes

- [#565](https://github.com/ofri-peretz/eslint/pull/565) [`4e26fd3`](https://github.com/ofri-peretz/eslint/commit/4e26fd3f7543fae34fb72dca029dafc9d254e831) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Two React rules now judge evidence rather than names.

  **`display-name`** reported every component. `hasDisplayNameInScope()` returned a
  hardcoded `false` under a comment reading "For now, always require explicit
  displayName", so `function Profile() {}` and `const Profile = () => {}` were both
  findings — in a codebase where every component is named, that is every component.
  React reads the display name off `Function.name` / `Class.name`, so those are
  already named and there was nothing to fix.

  It now reports the three shapes React genuinely cannot name: an anonymous
  `export default`, an anonymous class component, and `memo`/`forwardRef` with no
  binding to take a name from. Wrapper calls are walked through, so
  `const Row = memo(forwardRef(fn))` stays quiet. Measured at 4 of 67 files on the
  benchmark's safe corpus before the fix, all four this defect.

  If you were suppressing this rule because of the noise, it is worth re-enabling.

  **`alt-text`** now resolves `next/image` from its **import** rather than requiring
  `{ img: ['Image'] }` — a default nobody sets, on the framework most likely to need
  it. A renamed default import (`import Pic from 'next/image'`) is caught;
  `next/legacy/image` and `next/future/image` too. A same-named `<Image>` from an
  unrelated package is not, and neither is `getImageProps` aliased to `Image`, which
  returns props rather than rendering.

  This is new detection: expect findings on Next.js images that were previously
  invisible.

### Patch Changes

- Updated dependencies [[`20b22aa`](https://github.com/ofri-peretz/eslint/commit/20b22aab4cf3f49f9c3f72b8235550b55db92fb8)]:
  - @interlace/eslint-devkit@1.16.0

## 2.1.15

### Patch Changes

- [#499](https://github.com/ofri-peretz/eslint/pull/499) [`47070de`](https://github.com/ofri-peretz/eslint/commit/47070de2ccb391252891c72633191709a9bdd03c) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Bound the TypeScript peer range and declare the React peer

  `maintainability`, `react-features` and `import-next` shipped
  `"typescript": ">=4.8.4"`, which claims support for every future major —
  including ones the repo has already pinned Dependabot away from. The range is
  now the majors actually tested: `^4.8.4 || ^5.0.0 || ^6.0.0`.

  `react-a11y` and `react-features` lint `JSXElement`, `JSXAttribute` and
  `JSXOpeningElement` and named no React peer, so nothing recorded which React
  majors their rules were written against. Both now declare
  `react: ^17 || ^18 || ^19`, optional, so no adopter is forced to install it.

## 2.1.14

### Patch Changes

- [#407](https://github.com/ofri-peretz/eslint/pull/407) [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Correct the declared ESLint floor: `^8.0.0` → `^8.40.0`.

  `context.sourceCode` landed in ESLint 8.40. The shared devkit reads it without a
  fallback and 20 plugins read it directly, so on ESLint 8.0–8.39 the install
  resolved cleanly and then every rule threw
  `Cannot read properties of undefined (reading 'ast')` at lint time — npm reported
  nothing, because the manifest claimed the version was supported.

  Measured on 8.0.0 / 8.39.0 (throw on load) versus 8.40.0 / 8.57.1 / 9.0.0 /
  9.39.2 / 10.8.0 (all produce the expected finding). No runtime behaviour
  changes; this only makes the manifest match what the code can actually run.

- [#423](https://github.com/ofri-peretz/eslint/pull/423) [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Correct the ESLint peer range shown in the README Compatibility table.

  The manifest floor moved to 8.40.0, but every package README still advertised
  `^8.0.0 || ^9.0.0 || ^10.0.0`. The README is what npm renders on the package
  page, so the requirement consumers actually read disagreed with the one npm
  enforced: an install on 8.39.x warns about a peer conflict while the README
  says that version is supported.

  The range was missed by the original sweep because a markdown table escapes
  the union as `\|\|`, so a grep for the plain shape matched none of the 29
  files.

  Also updates `.agent/rules/readme-structure.md` and
  `.agent/compatibility-matrix.md`, which template this table for new packages,
  and adds a README-vs-manifest assertion to
  `scripts/__tests__/eslint-peer-floor.test.ts` so the two cannot drift again.

- Updated dependencies [[`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17), [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25), [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211)]:
  - @interlace/eslint-devkit@1.11.0

## 2.1.13

### Patch Changes

- [#411](https://github.com/ofri-peretz/eslint/pull/411) [`d0cc8b6`](https://github.com/ofri-peretz/eslint/commit/d0cc8b647a41c1a85950c87a60296ece0f3abc31) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Ship the JavaScript without tsc's layout.

  Every emitted `.js` is re-written through esbuild's `minifyWhitespace`, which
  removes indentation and line breaks. Across the ecosystem that is 3233 kB ->
  2023 kB of shipped JavaScript, a 37% cut; on disk a package install drops about
  28%. Indentation alone was ~32% of a compiled rule file.

  This is deliberately NOT minification. Identifiers keep their names, string
  contents are untouched, and the syntax tree is not rewritten — rule `meta`
  (messages, schema, docs URLs) stays byte-identical, which is what the docs site
  and `--print-config` read, and a stack trace from inside a rule still names
  the function it came from. Full mangling would have bought another 4 kB gzipped
  and cost both.

  Verified against the published artifact: identical lint findings including
  message IDs, identical rule names, and zero differences across every rule's
  meta, messages, schema and presets.

- Updated dependencies [[`7663cfd`](https://github.com/ofri-peretz/eslint/commit/7663cfda0d2c41b4c7dc0b4c680550cb74a27faa), [`d0cc8b6`](https://github.com/ofri-peretz/eslint/commit/d0cc8b647a41c1a85950c87a60296ece0f3abc31)]:
  - @interlace/eslint-devkit@1.10.0

## 2.1.12

### Patch Changes

- [#381](https://github.com/ofri-peretz/eslint/pull/381) [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Load rule modules on demand instead of at plugin load.

  Every plugin barrel used to `require` all of its rules the moment ESLint loaded
  the plugin, whether or not your config enabled them. `plugin.rules[id]` is only
  ever read for rules a config turns on, so the rest was parse-and-compile cost
  for code that never ran.

  The published entry now exposes each rule behind a getter, so a rule module is
  read the first time something asks for it. Measured on a 7-plugin config with 34
  rules enabled: 163 rule modules loaded and 251 ms of plugin load, against 34
  modules and 8.5 ms — total ESLint wall time 251 ms → 109 ms. On a preset that
  enables most of a plugin (`node-security/recommended`, 25 of 37) it is a wash,
  72 ms → 65 ms. It is never slower; the win scales with how many plugins you
  stack and how few of their rules you use.

  Nothing about the plugin API changes. `Object.keys(plugin.rules)` still lists
  every rule without loading any of them, repeated reads return the same object,
  and the `./oxlint` sub-export is the same plugin object it always was.

  `eslint-plugin-jwt` and `eslint-plugin-vercel-ai-security` also re-export their
  rule objects as named top-level exports, which cannot be deferred — those two
  keep loading eagerly.

- [#381](https://github.com/ofri-peretz/eslint/pull/381) [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Declare what we support, load only what we use

  **`tslib` is gone from every package.** It was a NON-optional peer of
  `@interlace/eslint-devkit`, so all 26 plugins declared it as a dependency to
  satisfy that peer — 124 kB every consumer installed so twelve
  `require("tslib")` calls could resolve. The shipped JavaScript now inlines
  the TypeScript helpers instead (`--importHelpers false` on the emit pass that
  already re-writes it), costing ~9.5 kB in devkit. Zero `tslib` requires remain
  anywhere; verified by installing every plugin with no `tslib` in the tree and
  loading all 26 with every rule intact.

  **`eslint-plugin-import-next` had a phantom dependency.** Its rules
  `require("typescript")` at module load, but it was declared in neither
  `dependencies` nor `peerDependencies` — it worked only because something else
  in the tree happened to install it. A clean install crashed the whole plugin,
  not just the type-aware rules. `typescript` is now a required peer, which is
  what the code actually needs.

  **23 "technologies we support" declarations did nothing.** Seven plugins
  listed their target libraries in `peerDependenciesMeta` with no matching
  `peerDependencies` entry, and npm ignores meta for a package that is not
  declared a peer — verified by installing `eslint-plugin-express-security` and
  watching nothing install and nothing warn. `eslint-plugin-jwt` appeared to
  support six JWT libraries and formally supported none. All 23 are now real
  optional peers, matching the convention `pg`, `mongodb`, `prisma` and the
  other nine already followed:

  | plugin                                                          | technologies now actually declared                                                                    |
  | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
  | `eslint-plugin-jwt`                                             | jsonwebtoken, @nestjs/jwt, express-jwt, jose, jwks-rsa, jwt-decode                                    |
  | `eslint-plugin-lambda-security`                                 | @aws-sdk/client-lambda, @middy/core, @middy/http-cors, @middy/http-security-headers, @middy/validator |
  | `eslint-plugin-express-security`                                | express, helmet, cors, csurf, express-rate-limit                                                      |
  | `eslint-plugin-nestjs-security`                                 | @nestjs/common, @nestjs/throttler, class-validator, class-transformer                                 |
  | `eslint-plugin-vercel-ai-security`                              | ai                                                                                                    |
  | `eslint-plugin-maintainability`, `eslint-plugin-react-features` | typescript                                                                                            |

  All optional, so nothing is installed on the consumer’s behalf — the
  declaration is the supported-technology signal, which is exactly what it was
  meant to be.

  **A new gate compares declared dependencies against what the emitted
  JavaScript actually loads**, in both directions: a `require` with no
  declaration (works until someone installs cleanly) and a declaration nothing
  requires (weight every consumer pays). It understands that a dependency may
  exist to satisfy an optional peer of another dependency, which is why
  `eslint-plugin-import-next` legitimately declares `oxc-resolver` that devkit
  lazily loads.

- [#335](https://github.com/ofri-peretz/eslint/pull/335) [`47cde07`](https://github.com/ofri-peretz/eslint/commit/47cde07f13fb128e973a46f2a66a68c3419cdef3) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix the `./oxlint` subpath export, which pointed at `src/oxlint.js` — a file no build produces. `require('<package>/oxlint')` threw MODULE_NOT_FOUND on every published package, while every README documented that exact wiring for oxlint's `jsPlugins`. The export now points at the build output, `dist/src/oxlint.js`.

  The path was hardcoded in `scripts/generate-oxlint-shims.ts`, so the generator rewrote any manual correction back to the broken value on the next drift check — fixed there rather than per package.

  This release also carries npm provenance: the affected packages were last published from a workstation, which has no OIDC token to attest with, so the published tarballs had no attestation. Publishing through the release workflow signs them.

- Updated dependencies [[`85e57a7`](https://github.com/ofri-peretz/eslint/commit/85e57a7c2facace33cae73749f6385fb8c7da41b), [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98), [`e5d31ab`](https://github.com/ofri-peretz/eslint/commit/e5d31abb924de8473ba64093d6d514f3c44049ae), [`1fb1cad`](https://github.com/ofri-peretz/eslint/commit/1fb1caddf8e5c20d43de9cede5d66565b297bee6), [`d1a3d8c`](https://github.com/ofri-peretz/eslint/commit/d1a3d8c62778ed027a8c522a3cf9b12a3b1c90b9)]:
  - @interlace/eslint-devkit@1.8.0

## 2.1.11

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 2.1.10

### Patch Changes

- [#338](https://github.com/ofri-peretz/eslint/pull/338) [`dc25c81`](https://github.com/ofri-peretz/eslint/commit/dc25c81ffda3c261c9f3d80a87931679cf8c059f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Re-publish every package so npm carries the optimised artifact

  No source changed. This is a no-op patch whose entire purpose is to ship the
  artifact the current build already produces.

  **Manifests.** `scripts` and `devDependencies` are now stripped from every
  published `package.json`. Neither can do anything in a consumer’s
  node_modules — npm never runs one and never installs the other — but they
  shipped in all 27 manifests, cluttered the npm page, and were read by SCA
  tools scanning installed manifests. No package declares a lifecycle hook, so
  nothing observable changes. Every published package is bumped so this applies
  uniformly rather than to a subset.

  **Tarballs.** 20 packages were last published before the build pipeline
  changed and still ship `AGENTS.md`, `CHANGELOG.md`, JSDoc in the emitted
  `.js`, and the full generated `.d.ts` tree:

  | package                            | published | rebuilt | saving  |
  | ---------------------------------- | --------- | ------- | ------- |
  | `eslint-plugin-react-features`     | 547 kB    | 320 kB  | −227 kB |
  | `eslint-plugin-secure-coding`      | 653 kB    | 477 kB  | −176 kB |
  | `eslint-plugin-conventions`        | 241 kB    | 116 kB  | −125 kB |
  | `eslint-plugin-browser-security`   | 380 kB    | 291 kB  | −89 kB  |
  | `eslint-plugin-maintainability`    | 178 kB    | 116 kB  | −62 kB  |
  | `eslint-plugin-react-a11y`         | 232 kB    | 173 kB  | −59 kB  |
  | `eslint-plugin-reliability`        | 148 kB    | 90 kB   | −58 kB  |
  | `eslint-plugin-vercel-ai-security` | 187 kB    | 130 kB  | −57 kB  |
  | `eslint-plugin-operability`        | 90 kB     | 43 kB   | −47 kB  |
  | `eslint-plugin-jwt`                | 140 kB    | 95 kB   | −45 kB  |
  | `eslint-plugin-modularity`         | 98 kB     | 58 kB   | −40 kB  |
  | `eslint-plugin-nestjs-security`    | 122 kB    | 86 kB   | −36 kB  |
  | `eslint-plugin-sqlite-security`    | 54 kB     | 20 kB   | −34 kB  |
  | `eslint-plugin-sequelize-security` | 54 kB     | 21 kB   | −34 kB  |
  | `eslint-plugin-prisma-security`    | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-mysql-security`     | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-typeorm-security`   | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-drizzle-security`   | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-knex-security`      | 51 kB     | 19 kB   | −32 kB  |
  | `eslint-plugin-modernization`      | 45 kB     | 38 kB   | −7 kB   |

  Those 20 go from 3428 kB to 2169 kB — **−36.7%**. The remaining
  7 were released after the pipeline change and only gain the manifest strip.

  A new check in `scripts/check-published-artifacts.ts` fails the build if
  `scripts` or `devDependencies` ever reappear in a published manifest, so the
  strip cannot silently regress.

  The dependency ranges did **not** need updating: every plugin pins
  `@interlace/eslint-devkit` with a caret that 1.6.0 satisfies, verified by a
  clean install of an unchanged plugin resolving devkit 1.6.0 with zero
  dependencies and no `typescript` in the tree.

- Updated dependencies [[`dc25c81`](https://github.com/ofri-peretz/eslint/commit/dc25c81ffda3c261c9f3d80a87931679cf8c059f)]:
  - @interlace/eslint-devkit@1.6.1

## 2.1.9

### Patch Changes

- [#294](https://github.com/ofri-peretz/eslint/pull/294) [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Rewrite `description` and `keywords` on every published package for npm search discovery. npm ranks on name, description, and keywords, and the registry only picks up these fields at publish — so this is metadata-only and takes effect for each package on its next release.

  **Descriptions now lead with the search phrase.** Every one starts `ESLint plugin for <the thing you'd search>` instead of a brand-first or category-first framing, and names the concrete vulnerabilities the plugin actually detects. Three were corrected while doing so:

  - `eslint-plugin-import-next` claimed "100x faster no-cycle detection". No 100x measurement exists: `CLAIMS.md` records **3.1x end-to-end** (8x in pure rule execution) on a 5,483-file React codebase, and the highest number in any benchmark result is 54.9x on the synthetic corpus. The description now states the real-codebase figure.
  - `eslint-plugin-secure-coding` claimed SQL injection, XSS and CSRF coverage — none of which are its rules. It now names what it does detect: LDAP, XPath, XXE, GraphQL and template injection, unsafe deserialization, ReDoS, missing authentication, and PII in logs.
  - `eslint-plugin-secure-coding` ("89 rules") and `eslint-plugin-react-a11y` ("37 rules") hard-coded rule counts that had drifted from reality. Counts are generated into `interlace-numbers.json`; hand-typed copies are removed rather than corrected.

  **Keywords now match the vocabulary of the plugins that rank.** `eslint-plugin-security`, `eslint-plugin-jsx-a11y`, `eslint-plugin-n` and `eslint-plugin-import` all carry the `eslint` / `eslintplugin` / `eslint-plugin` trio — six of our packages were missing `eslintplugin`, and every one now carries all three plus `static-analysis`, `linting` and `code-quality`. Security plugins add `sast`, `appsec` and `vulnerability`; `node-security` and `secure-coding` also carry `nodesecurity`, the exact keyword `eslint-plugin-security` ranks on. Each plugin gained the CWE identifiers and attack names for what it detects (`cwe-78` command injection, `cwe-22` path traversal, `cwe-89` SQL injection, `cwe-79` XSS, `cwe-347` JWT algorithm confusion, `cwe-352` CSRF, `cwe-943` NoSQL injection), and `node-security` gained the crypto vocabulary it had been missing entirely despite absorbing the crypto rule set (`crypto`, `cryptography`, `weak-hash`, `md5`, `sha1`, `timing-attack`).

  No rule behavior, exports, or configuration changes.

- Updated dependencies [[`e1cdf83`](https://github.com/ofri-peretz/eslint/commit/e1cdf83e3db761907f0ab06f7fc6c1f1da7513a5), [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358)]:
  - @interlace/eslint-devkit@1.4.3

## 2.1.8

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 2.1.7

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 2.1.6

### Patch Changes

- [#180](https://github.com/ofri-peretz/eslint/pull/180) [`5650ecd`](https://github.com/ofri-peretz/eslint/commit/5650ecde72b6157f94a2accef18f48c33e9b5605) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix: role-aware false-positive reduction in three Base UI / headless UI rules

  click-events-have-key-events, interactive-supports-focus, and
  no-static-element-interactions now recognize interactive ARIA roles
  (button, link, menuitem, combobox, etc.) and skip reporting when an
  element explicitly declares one. This eliminates false positives on
  Base UI and other headless-component patterns where `<div role="button">`
  is the correct composition technique.

- Updated dependencies [[`736a5fe`](https://github.com/ofri-peretz/eslint/commit/736a5fed47e673f6157ea900b29fe2a54e4bc7df)]:
  - @interlace/eslint-devkit@1.4.1

## 2.1.5 — 2026-02-09

This was a version bump only for eslint-plugin-react-a11y to align it with other projects, there were no code changes.

## 2.1.3 — 2026-02-08

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 2.1.2 — 2026-02-06

### Bug Fixes

- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ❤️ Thank You

- Ofri Peretz

## 2.1.1 — 2026-02-02

This was a version bump only for eslint-plugin-react-a11y to align it with other projects, there were no code changes.

## 1.0.0 — 2025-12-05

### Added

- Initial release with 37 accessibility rules
- WCAG 2.1 Level A, AA, and AAA coverage
- LLM-optimized error messages with structured 2-line format
- Auto-fix capabilities for applicable rules
- ESLint 8 and ESLint 9 flat config support
- TypeScript type definitions for all rule options
- Four preset configurations:
  - `recommended` - Balanced accessibility enforcement
  - `strict` - All rules as errors
  - `wcag-a` - WCAG 2.1 Level A compliance
  - `wcag-aa` - WCAG 2.1 Level AA compliance

### Rule Categories

- **Anchor Rules (3)**: `anchor-ambiguous-text`, `anchor-has-content`, `anchor-is-valid`
- **ARIA Rules (4)**: `aria-activedescendant-has-tabindex`, `aria-props`, `aria-role`, `aria-unsupported-elements`
- **Form & Input Rules (3)**: `autocomplete-valid`, `control-has-associated-label`, `label-has-associated-control`
- **Event Rules (2)**: `click-events-have-key-events`, `mouse-events-have-key-events`
- **Content Rules (5)**: `heading-has-content`, `html-has-lang`, `iframe-has-title`, `lang`, `media-has-caption`
- **Image Rules (2)**: `img-redundant-alt`, `img-requires-alt`
- **Interactive Element Rules (6)**: `interactive-supports-focus`, `no-interactive-element-to-noninteractive-role`, `no-noninteractive-element-interactions`, `no-noninteractive-element-to-interactive-role`, `no-noninteractive-tabindex`, `no-static-element-interactions`
- **Focus & Navigation Rules (5)**: `no-access-key`, `no-aria-hidden-on-focusable`, `no-autofocus`, `no-keyboard-inaccessible-elements`, `tabindex-no-positive`
- **Visual & Distraction Rules (3)**: `no-distracting-elements`, `no-missing-aria-labels`, `no-redundant-roles`
- **Role Rules (3)**: `role-has-required-aria-props`, `role-supports-aria-props`, `prefer-tag-over-role`
- **Scope Rule (1)**: `scope`
