#!/usr/bin/env tsx

/**
 * lint-name-inference.ts — a name is not a type.
 *
 * The sibling of the AST-not-printed-source doctrine, and the systemic root
 * cause behind #504, #505, #506 and four already fixed (#490, #496, #500, and
 * the deprecated-rule removal in #468):
 *
 *   | rule                          | inferred from          | reality           |
 *   | no-timing-unsafe-compare      | a variable named token | compared to a literal |
 *   | jwt/no-decode-without-verify  | a method named decode  | a TOML parser     |
 *   | no-sensitive-data-exposure    | the word password      | English prose     |
 *   | detect-suspicious-dependencies| a name near react      | preact, a real package |
 *
 * WHAT THIS GATES, precisely: a SUBSTRING test against an identifier's
 * spelling. Not exact membership — `REQUEST_ROOTS.has(node.name)` matching
 * `req`/`request` is a naming convention with a century of Express behind it,
 * and treating it as a defect would flag two dozen rules that are fine.
 *
 * Substring is the different, sharper thing. `propName.includes('phone')`
 * matches `phoneBookLength`. `objectName.includes('app')` matches
 * `appleCount`. `name.includes('react')` matches `preact` — a real package,
 * which is the exact defect in the table above. The claim "this identifier
 * contains these letters, therefore it holds a secret" is not evidence, and
 * every entry in that table is an instance of it.
 *
 * DIRECTION MATTERS and the registry records it:
 *   - `report`  — a finding is raised because a name contains a word. A wrong
 *                 guess is a false positive shipped to a user's console.
 *   - `suppress`— a finding is withheld because a name contains a word
 *                 (`trustedLibraries.some(l => calleeName.includes(l))`). A
 *                 wrong guess is a false NEGATIVE, which is quieter and, per
 *                 the precision/recall work, the one we keep buying by
 *                 accident. Recorded rather than waved through.
 *
 * Detection is deliberately over-inclusive and the registry absorbs the
 * existing set with reasons, the same way GRANDFATHERED does in
 * lint-plugin-taxonomy.ts. The ratchet is the point: a rule NOT in the
 * registry that starts matching a name by substring fails the build, so this
 * class cannot arrive unnoticed again. A registry entry whose sites have all
 * gone is also a failure, so the debt list cannot rot after a fix.
 *
 * KNOWN BLIND SPOT: detection is intra-procedural. It tracks a binding whose
 * initializer mentions `.name`, so it sees `const n = node.name; n.includes('x')` but
 * not the same test split across two functions — `nameOf(node)` returning the name and
 * a second function testing the string it was handed. `eslint-plugin-node-security`'s
 * `utils/credential-evidence.ts` is exactly that shape: it decides a stored value is a
 * secret by matching credential words against a name, and this gate cannot see it. The
 * match is documented at its call site and in the two rules' docs instead. Closing this
 * means following values across functions, which is a different instrument.
 *
 * ponytail: file-level, not site-level. Line numbers churn on every edit and
 * a registry keyed to them would be wrong within a week. The cost is that
 * ADDING a second name-substring site to an already-registered rule does not
 * trip the gate — accepted, because the entry is already debt and already
 * names the rule for the audit.
 *
 * Usage:
 *   tsx scripts/lint-name-inference.ts           # exit non-zero on a new violation
 *   tsx scripts/lint-name-inference.ts --quiet   # only print on failure
 *   tsx scripts/lint-name-inference.ts --list    # print every site it can see
 */

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import process from 'node:process';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PACKAGES_DIR = path.join(REPO_ROOT, 'packages');

/**
 * String methods that decide something from a *fragment* of a spelling.
 *
 * `startsWith`/`endsWith` belong here for the same reason the others do, and
 * their absence was a hole a fix could walk straight through: PR #737 changed
 * `className.includes(pattern)` to `className.endsWith(pattern)` — a genuine
 * improvement, since `Requestor` no longer matched `Request` — and in doing so
 * moved the code out of this gate's range. The inference did not go away; the
 * gate stopped seeing it.
 *
 * A prefix or suffix test is still a name deciding a type. `endsWith('Dto')`
 * exempts `OrderDto` whatever it contains, and renaming the class changes the
 * verdict — the same failure the `includes` cases have, minus the mid-word
 * collisions.
 */
const SUBSTRING_METHODS = 'includes|indexOf|search|match|startsWith|endsWith';

/**
 * `const varName = node.id.name…;` — a binding holding an identifier's spelling.
 * Captures the whole initializer, across lines, so the tokenisation check below
 * can see the entire chain.
 */
const NAME_BINDING = /(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?=([^;]*);)/g;

/**
 * A name that has been split into words is no longer a string — `.includes` on
 * it is Array.prototype.includes, which is EXACT element membership, not a
 * substring test. That distinction is the entire subject of this gate, so
 * getting it wrong here would be self-refuting.
 *
 * `no-sensitive-data-exposure` is the rule that forced this: it tokenises
 * `node.callee.name` on camelCase boundaries and then asks `words.includes('log')`,
 * with a comment noting that `login`, `logout`, `dialog`, `catalog` and `blog`
 * all contain "log" and none is a logger. That is the hardened form — the fix
 * for this defect class, not an instance of it. Flagging it would have told the
 * author to undo the correct thing.
 */
const TOKENISED = /\.split\(/;

/**
 * `const WORDS = ['password', 'token', …]` — a vocabulary of string literals.
 *
 * Four or more entries, because two or three literals are usually an enum or a
 * pair of method names; a list this long is a dictionary someone intends to
 * substring-match against an identifier.
 */
const WORD_LIST =
  /(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:new Set\()?\[\s*((?:'[^']*'|"[^"]*")\s*,\s*){3,}/g;

/**
 * `x.name.includes(` / `x.name.toLowerCase().includes(` — the inline form,
 * and the same thing written against a resolver call:
 * `propertyName(node)?.includes('token')`.
 */
const INLINE_NAME_SUBSTRING = new RegExp(
  `(?:\\.name|(?:propertyName|objectKeyName|memberPropertyName|memberPath)\\([^)]*\\)\\??)(?:\\.toLowerCase\\(\\)|\\.toUpperCase\\(\\))?\\??\\.(?:${SUBSTRING_METHODS})\\(`,
);

/**
 * A LIST OF REGEXES tested against a name — the same defect wearing a
 * different syntax.
 *
 * `const P = [/^set[A-Z]/, /dispatch/i, /Ref$/]` followed by
 * `P.some((p) => p.test(name))` is a dictionary lookup on a spelling exactly as
 * much as `WORDS.some((w) => name.includes(w))` is. Only the matcher changed.
 *
 * This gate did not see it, and three rules shipped the defect through the
 * hole: `hooks-exhaustive-deps` decided which React values were "stable" from
 * `/^set[A-Z]/`, `/dispatch/i` and `/Ref$/`, which both reported real refs
 * whose names did not fit AND silently exempted reactive values whose names
 * did — a missing dependency named `setUpValue` was dropped without a word.
 *
 * Two occurrences of `/…/` in a bracketed list are enough: a pair of regexes
 * fed to `.test()` is already a vocabulary, and requiring three would have let
 * the `hooks-exhaustive-deps` list through at its original size.
 */
const REGEX_LIST =
  /(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*\[\s*(?:\/(?:[^/\\\n]|\\.)+\/[gimsuy]*\s*,\s*)+\/(?:[^/\\\n]|\\.)+\/[gimsuy]*/g;

/**
 * A spelling does not only arrive as `.name`.
 *
 * The devkit's resolvers — `propertyName`, `objectKeyName`,
 * `memberPropertyName`, `memberPath` — each RETURN an identifier's SPELLING.
 * `staticString` is deliberately NOT among them: it returns a string
 * literal's CONTENT, and `importPath.startsWith('./')` on a module specifier
 * is not this defect class at all. Including it produced four false alarms
 * immediately, which is how a gate earns being switched off. `propertyName` exists
 * so a rule reads `o['k']` the same as `o.k`, and moving 150 rules onto it put
 * every name-substring site behind a call with no `.name` in it. This gate
 * then reported the debt as PAID and asked for the registry entry to be
 * deleted, while `no-buffer-overread` went on testing `/^(?:read|write)[A-Z]/`
 * against a method spelling. A gate that goes quiet when the code is
 * refactored is worse than no gate: it hands you a green tick for the change
 * that hid the defect.
 */
const SPELLING_SOURCE =
  /\.name\b|\b(?:propertyName|objectKeyName|memberPropertyName|memberPath)\s*\(/;

/** `/…/.test(x.name)` — a literal regex tested directly against a spelling. */
const INLINE_NAME_REGEX =
  /\/(?:[^/\\\n]|\\.)+\/[gimsuy]*\.test\(\s*(?:[A-Za-z_$][\w$.]*\.name\b|(?:propertyName|objectKeyName|memberPropertyName|memberPath)\s*\()/;

export interface Site {
  line: number;
  text: string;
}

/**
 * Find sites where an identifier's spelling is tested by substring.
 *
 * Two forms are recognised: the inline `node.id.name.includes('x')`, and the
 * two-step `const varName = node.id.name` followed by `varName.includes('x')`,
 * which is the more common shape because the name is usually lowercased first.
 */
export function findNameSubstringSites(source: string): Site[] {
  const lines = source.split('\n');

  const nameBindings = new Set<string>();
  NAME_BINDING.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = NAME_BINDING.exec(source)) !== null) {
    const initializer = match[2];
    // The initializer is read through a LOOKAHEAD so the match consumes only
    // `const x =`. Consuming it swallowed everything to the first `;`, which
    // for `const isUntrusted = (n) => { const varName = n.name…; }` is inside
    // the arrow body — so the inner binding was skipped and the rule went
    // undetected. Two earlier shapes of this regex each dropped a real site.
    if (!SPELLING_SOURCE.test(initializer)) continue;
    if (TOKENISED.test(initializer)) continue;
    nameBindings.add(match[1]);
  }

  // Identifiers are interpolated into regex sources below. `$` is legal in a
  // TypeScript identifier and is an anchor in a regex, so an unescaped
  // `patterns$` compiles to "patterns" followed by end-of-input and the matcher
  // silently stops finding `patterns$.some(...)`. A gate that quietly matches
  // nothing is worse than one that errors.
  const escape = (id: string): string =>
    id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const boundSubstring = nameBindings.size
    ? new RegExp(
        `\\b(?:${[...nameBindings].map(escape).join('|')})\\.(?:${SUBSTRING_METHODS})\\(`,
      )
    : null;

  // The interprocedural shape the header used to call a known blind spot, and
  // route this file's own author around: rather than testing `node.name` here,
  // a helper returns the spelling and a SECOND function substring-matches a word
  // list against the string it was handed. No `.name` appears near the test, so
  // every check above stays silent.
  //
  // `credential-evidence.ts` was exactly this and shipped green — the blind spot
  // was written into this file's doc comment instead of being closed, which is
  // the "documenting a defect is not mitigating it" mistake in its purest form.
  //
  // Catching the VOCABULARY instead of the haystack closes it without needing to
  // follow values across functions: a four-plus list of string literals fed to
  // `.some(w => x.includes(w))` is a dictionary lookup on a name whatever the
  // haystack was called or wherever it came from.
  const wordLists = new Set<string>();
  WORD_LIST.lastIndex = 0;
  let list: RegExpExecArray | null;
  while ((list = WORD_LIST.exec(source)) !== null) wordLists.add(list[1]);

  const vocabularySubstring = wordLists.size
    ? new RegExp(
        `\\b(?:${[...wordLists].join('|')})\\.(?:some|find|filter|every)\\([^)]*\\.(?:${SUBSTRING_METHODS})\\(`,
      )
    : null;

  // The same vocabulary idea, matched by regex instead of substring.
  const regexLists = new Set<string>();
  REGEX_LIST.lastIndex = 0;
  let rlist: RegExpExecArray | null;
  while ((rlist = REGEX_LIST.exec(source)) !== null) regexLists.add(rlist[1]);

  // `[^;\n]*?` rather than `[^)]*`: the callback is usually written
  // `(pattern) => pattern.test(name)`, and a class excluding `)` stops dead at
  // the arrow's own parameter parens. That is not hypothetical — the first
  // version of this detector missed the exact `hooks-exhaustive-deps` shape it
  // was written for, and only a control that reintroduced that code into a real
  // rule file showed it.
  // The HAYSTACK must be a name, unlike the substring detector which matches
  // the list alone.
  //
  // Matching any `.test(` gave 8 false alarms for every true one: regex lists
  // are the normal way to analyse string CONTENT — a SQL statement, a JWT
  // header, a postMessage origin — and `PATTERNS.some(p => p.test(text))` on a
  // resolved literal is not this defect class at all. A gate that is 8:1 noise
  // gets switched off, and then it protects nothing.
  //
  // So the operand must be a binding known to hold a `.name`, or be spelled
  // `name` / `…Name` — which is what a parameter carrying a spelling is called
  // when it arrives from another function, the interprocedural shape the header
  // describes.
  const nameLike = `(?:${[...nameBindings, 'name'].join('|')}|[A-Za-z_$][\\w$]*Name)`;
  const vocabularyRegex = regexLists.size
    ? new RegExp(
        `\\b(?:${[...regexLists].map(escape).join('|')})\\.(?:some|find|filter|every)\\([^;\\n]*?\\.test\\(\\s*${nameLike}\\s*\\)`,
      )
    : null;

  // And the two-step form: `const n = node.name` then `/…/.test(n)`.
  // Same escaped-character atom REGEX_LIST uses, not `[^/\n]+`. A regex literal
  // may contain an escaped slash — `/foo\/bar/` — and the simpler class stops
  // at it, so the literal ends early and the site goes undetected.
  const boundRegex = nameBindings.size
    ? new RegExp(
        `\\/(?:[^/\\\\\\n]|\\\\.)+\\/[gimsuy]*\\.test\\(\\s*(?:${[...nameBindings].map(escape).join('|')})\\b`,
      )
    : null;

  const sites: Site[] = [];
  lines.forEach((raw, index) => {
    const text = raw.trim();
    // Prose in a comment describes this pattern constantly — including in this
    // file's own header — and must never count as a site.
    if (text.startsWith('//') || text.startsWith('*') || text.startsWith('/*'))
      return;
    if (
      INLINE_NAME_SUBSTRING.test(raw) ||
      boundSubstring?.test(raw) ||
      vocabularySubstring?.test(raw) ||
      INLINE_NAME_REGEX.test(raw) ||
      boundRegex?.test(raw) ||
      vocabularyRegex?.test(raw)
    ) {
      sites.push({ line: index + 1, text: text.slice(0, 120) });
    }
  });
  return sites;
}

interface RegistryEntry {
  /** Path relative to packages/. */
  file: string;
  /** `report` raises a finding from a name; `suppress` withholds one. */
  direction: 'report' | 'suppress';
  reason: string;
}

/**
 * The existing set, measured 2026-08-13 across 271 rule files. Every entry is
 * debt, not an exemption — the target state is that a rule resolves the
 * identifier to an import, a call target or a value before claiming anything
 * about it.
 */
const REGISTERED: RegistryEntry[] = [
  {
    file: 'eslint-plugin-maintainability/src/rules/maintainability/no-dead-store.ts',
    direction: 'suppress',
    reason:
      'A leading `_` is the written convention for "declared but deliberately unused" (TypeScript `noUnusedParameters`, typescript-eslint `argsIgnorePattern`). The spelling is the author opting out, not a type inferred from a name.',
  },
  {
    file: 'eslint-plugin-maintainability/src/rules/maintainability/no-unused-function-argument.ts',
    direction: 'suppress',
    reason:
      'A leading `_` is the written convention for "declared but deliberately unused" (TypeScript `noUnusedParameters`, typescript-eslint `argsIgnorePattern`). The spelling is the author opting out, not a type inferred from a name.',
  },
  {
    file: 'eslint-plugin-maintainability/src/rules/maintainability/no-unused-vars.ts',
    direction: 'suppress',
    reason:
      'A leading `_` is the written convention for "declared but deliberately unused" (TypeScript `noUnusedParameters`, typescript-eslint `argsIgnorePattern`). The spelling is the author opting out, not a type inferred from a name.',
  },
  // ═══════════════════════════════════════════════════════════════════════
  // Surfaced when `startsWith`/`endsWith` joined SUBSTRING_METHODS. A prefix or
  // suffix test is a name deciding a type just as much as `includes` is; the
  // list simply never named them, so these sites predate this gate rather than
  // regress against it.
  // ═══════════════════════════════════════════════════════════════════════

  // --- Names widen detection here; they never withhold a finding. ---
  {
    file: 'eslint-plugin-node-security/src/rules/no-timing-unsafe-compare/index.ts',
    direction: 'report',
    reason:
      'A secret-vocabulary word in an identifier (`token`, `signature`, `clientSecret`) is what makes a compare suspicious, and it only ever ADDS a report: a timing-unsafe compare cannot be typed, because the secret side carries no type marker, so vocabulary plus data-flow evidence (a request read, a server-held value, a configured `process.env` or imported `config` secret) is the only signal there is. `containsWord` / `isWordBoundary` keep the match to exact word boundaries: a six-letter pattern still matches `clientsecret`, a short one matches only a whole word, so `secretary`, `maxTokens` and `hashtag` stay out. The names exempting a compare (`nonSecretWords`, `nonSecretTails`) are exact word membership, not substring.',
  },

  // --- The spelling IS the specification. Not a heuristic. ---
  {
    file: 'eslint-plugin-conventions/src/rules/conventions/catch-error-name.ts',
    direction: 'report',
    reason:
      'This is a naming rule: the spelling of a caught parameter is the thing it judges. The suffix tests only ACCEPT names ending in the expected one (`readError`, `read_error`) and unused `_x` parameters; no type or identity is inferred from a name.',
  },
  {
    file: 'eslint-plugin-conventions/src/rules/conventions/consistent-json-file-read.ts',
    direction: 'report',
    reason:
      'The regex tests the VALUE of an encoding string literal (`utf8`, `utf-8`, `UTF8`) passed to `readFile`, not an identifier name; the encoding spelling is the specification.',
  },
  {
    file: 'eslint-plugin-conventions/src/rules/conventions/custom-error-definition.ts',
    direction: 'report',
    reason:
      'The rule enforces a SPELLING convention (an `Error`-suffixed class name), so the identifier text is the specification. The base-class test only decides whether a class is an error subclass; it never withholds a finding on a spelling alone.',
  },
  {
    file: 'eslint-plugin-import-next/src/utils/order-upstream.ts',
    direction: 'report',
    reason:
      'The tested string is an import SOURCE value (`import x from "../a"`), not an identifier: `..`, `../` and `./` are relative-specifier syntax by the Node resolution grammar, and a bare `\\w` or `@scope/` start is a package name by the same grammar. Ported from eslint-plugin-import src/core/importType.js, whose test suite this file is graded against.',
  },
  {
    file: 'eslint-plugin-lambda-security/src/rules/no-exposed-debug-endpoints/index.ts',
    direction: 'report',
    reason:
      'The tested string is a URL path VALUE (an API Gateway route), not an identifier: `/debug/vars` is under `/debug` by the path grammar, segment-bounded so `/testimonials` is not `/test`. The local is merely named `path`.',
  },
  {
    file: 'eslint-plugin-react-a11y/src/rules/aria-props.ts',
    direction: 'report',
    reason:
      'startsWith("aria-") is the ARIA specification, not a guess: an attribute spelled aria-* IS an ARIA attribute by definition. Renaming it makes it a different attribute.',
  },
  {
    file: 'eslint-plugin-react-a11y/src/utils/jsx-static.ts',
    direction: 'suppress',
    reason:
      'A lowercase first letter IS the JSX specification for an intrinsic element: `<div>` compiles to the string "div", `<Div>` to a reference to the component `Div`. The spelling decides what is rendered, so it decides whether a rule can see the DOM element; components stay silent.',
  },
  {
    file: 'eslint-plugin-react-a11y/src/rules/scope.ts',
    direction: 'suppress',
    reason:
      "Structural DOM-tag test, mirrors upstream's dom.has(tag) without a value list. A lowercase first letter is the JSX definition of an intrinsic element (`<th>` is the string \"th\", `<Th>` a component), and a hyphen, colon or dot makes the tag a custom element, a namespaced tag or a member component. The spelling decides whether the rule can see a DOM element at all; components stay silent unless settings['jsx-a11y'] maps them.",
  },
  {
    file: 'eslint-plugin-react-features/src/utils/function-component.ts',
    direction: 'report',
    reason:
      'A capital first letter IS React\'s definition of a component: JSX renders `<Card />` as the component `Card` and `<card />` as the DOM tag "card", and the Rules of Hooks name components the same way. It is combined with the structural test that the function returns JSX; a `memo` / `forwardRef` argument is decided by binding.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/jsx-no-bind.ts',
    direction: 'suppress',
    reason:
      'A lowercase first letter IS the JSX specification for an intrinsic element: `<div onClick={f.bind(this)}>` compiles to the string "div", `<Div>` to the component `Div`. The test only serves upstream\'s `ignoreDOMComponents` option, which by its own definition skips DOM elements, so the spelling is the option\'s contract; member tags (`<foo.Bar>`) are excluded structurally.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/component-api/no-inline-style.ts',
    direction: 'suppress',
    reason:
      'A leading `--` IS the CSS Custom Properties specification for a custom property name (`--snp-x`). Setting one inline is the documented way to pass a dynamic value to a class, so a style key that starts with `--` is not static styling and the rule stays silent.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/component-api/no-is-prefix-prop.ts',
    direction: 'report',
    reason:
      'R8 ("boolean props default-false") is stated about a component\'s props type, and the only way a type declaration says "I am a props type" is its name: the `Props` suffix (`ButtonProps`, `Props`) is the convention every component in this codebase and its dogfood targets follows. Without the test the rule reported every `isXxx` field of a plain data interface that is never passed to a component (#1556). A type that is a props type under another name goes unreported, the conservative direction for a naming-convention rule.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/no-invalid-html-attribute.ts',
    direction: 'suppress',
    reason:
      "A hyphen in the tag name IS the HTML specification for a custom element name (`<my-widget>`), and React sets a custom element's attributes as written, so the HTML spelling (`class`, `for`) is correct there and the rule stays silent.",
  },
  {
    file: 'eslint-plugin-react-a11y/src/rules/aria-unsupported-elements.ts',
    direction: 'report',
    reason:
      'Same ARIA prefix as aria-props: the spelling defines the attribute.',
  },
  {
    file: 'eslint-plugin-react-a11y/src/rules/role-supports-aria-props.ts',
    direction: 'report',
    reason:
      'Same ARIA prefix as aria-props: the spelling defines the attribute.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/jsx-handler-names.ts',
    direction: 'report',
    reason:
      'A naming-convention rule. The name is the subject, not evidence for something else, so inferring from it is the entire point.',
  },
  {
    file: 'eslint-plugin-react-features/src/utils/prop-receiver.ts',
    direction: 'suppress',
    reason:
      'A lowercase first letter or a hyphen IS the JSX specification for a host element: `<div>` and `<my-widget>` compile to tag strings, `<Row>` to a reference to the value `Row`. A host element has no render to save, so the performance rules stay silent on it; a component is resolved by binding.',
  },
  {
    file: 'eslint-plugin-postgresql-security/src/rules/no-unsafe-query/index.ts',
    direction: 'suppress',
    reason:
      'endsWith("$") reads the static SQL text before an interpolation, not an identifier: a lone `$` there prefixes an interpolated index to form a `$1`-style bind placeholder (and `$$` opens a dollar-quoted body). Renaming any variable cannot change it.',
  },
  {
    file: 'eslint-plugin-jwt-security/src/utils/index.ts',
    direction: 'report',
    reason:
      'startsWith("@") and startsWith("npm:") parse a MODULE SPECIFIER, not an identifier. Scope and protocol prefixes are npm grammar. The gate cannot tell the two apart from the shape of the call.',
  },
  {
    file: 'eslint-plugin-nestjs-security/src/utils/project-context.ts',
    direction: 'report',
    reason:
      'startsWith(".") is a dotfile check on a DIRECTORY ENTRY, not an identifier spelling. Filesystem convention, not inference.',
  },

  {
    file: 'eslint-plugin-reliability/src/rules/reliability/no-array-push-result.ts',
    direction: 'suppress',
    reason:
      'Only withholds a report: a push inside a `forEach`/`xForEach(list, fn)` callback returns into an iterator that drops the value (`deepForEach(children, c => tabs.push(c))`, seen in an outside repo). A misnamed helper can only hide a finding, never raise one; resolving every helper to its definition is not possible across files.',
  },

  {
    file: 'eslint-plugin-test-quality/src/rules/no-async-suite-callback.ts',
    direction: 'suppress',
    reason:
      '`x` prefix is read on a call already resolved to a runner function (xdescribe); it only withholds a report on a skipped suite.',
  },
  {
    file: 'eslint-plugin-test-quality/src/rules/no-compound-assertion.ts',
    direction: 'report',
    reason:
      "`isX` marks a predicate only as an operand inside an assertion's own condition, to name its subject; the report is the compound assertion, which the assertion binding proves.",
  },
  {
    file: 'eslint-plugin-test-quality/src/rules/no-empty-test-file.ts',
    direction: 'suppress',
    reason:
      'Spellings of test declarations (`it`, `xit`, `ruleTester.run`) only count a file as having a test, so a wrong match can only withhold a report.',
  },
  {
    file: 'eslint-plugin-test-quality/src/rules/no-exclusive-tests.ts',
    direction: 'suppress',
    reason:
      'An anchored, exact alternation of runner globals, not a substring; it narrows which `.only` is reported.',
  },
  {
    file: 'eslint-plugin-test-quality/src/rules/no-indeterminate-chai-assertion.ts',
    direction: 'report',
    reason:
      '`includes`/`indexOf` are array membership over the words of a chai chain, not substrings of a name.',
  },
  {
    file: 'eslint-plugin-test-quality/src/rules/no-unexplained-test-skip.ts',
    direction: 'report',
    reason:
      "`x` prefix is read on a call already resolved to a runner function (xit, xdescribe, xtest), where it is the runner's own skip spelling.",
  },
  {
    file: 'eslint-plugin-test-quality/src/rules/require-hooks-before-test-cases.ts',
    direction: 'report',
    reason:
      '`after` prefix is read on a call already resolved to a runner hook (after, afterEach, afterAll).',
  },
  {
    file: 'eslint-plugin-test-quality/src/rules/require-test-assertion.ts',
    direction: 'suppress',
    reason:
      '`x` prefix is read on a call already resolved to a runner function; it only withholds a report on a skipped test.',
  },
  {
    file: 'eslint-plugin-test-quality/src/utils/comparison.ts',
    direction: 'report',
    reason:
      '`includes` is array membership over chai chain words, and `eql` is a method already in CHAI_COMPARISONS.',
  },

  // --- Real debt: a name deciding a type. ---
  {
    file: 'eslint-plugin-maintainability/src/rules/error-handling/no-missing-error-context.ts',
    direction: 'report',
    reason:
      'endsWith("Error") decides a class is an error type from its spelling. A class named Error-something need not extend Error, and one that does need not say so. Wants the binding.',
  },
  {
    file: 'eslint-plugin-reliability/src/rules/error-handling/no-missing-error-context.ts',
    direction: 'report',
    reason: 'Same endsWith("Error") inference as the maintainability copy.',
  },
  {
    file: 'eslint-plugin-modularity/src/rules/ddd-value-object-immutability.ts',
    direction: 'suppress',
    reason:
      'endsWith over a configured suffix list decides value-object-ness by name. A suppression, so each miss costs a real finding. Same shape as ddd-anemic-domain-model.',
  },
  {
    file: 'eslint-plugin-secure-coding/src/rules/no-hardcoded-credentials/index.ts',
    direction: 'suppress',
    reason:
      'endsWith("label"|"labels"|"name"|"placeholder") suppresses on the spelling of the surrounding key. A credential assigned to a key ending in "name" is still a credential.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  // Surfaced 2026-08-25 when the scanner stopped reading only
  // `<rule>/index.ts`. 207 rule files had never been opened — nearly half the
  // ecosystem — so every rule under a category directory was invisible to this
  // gate for its whole existence.
  //
  // Several below are the JSX/React CONVENTION, not this defect class:
  // `/^[A-Z]/.test(name)` to tell a component from a host element is the
  // language's own rule, and `elementName.name.includes('-')` is the HTML spec's
  // definition of a custom element. They are registered because the detector
  // cannot tell a convention from a vocabulary, and pretending otherwise would
  // mean special-casing the gate around them.
  //
  // `ddd-anemic-domain-model` is the opposite and the worst in the set: eight
  // `.includes()` calls against `repository`, `service`, `api`, `client`, `dao`
  // to decide what a class IS.
  // ═══════════════════════════════════════════════════════════════════════
  {
    file: 'eslint-plugin-conventions/src/rules/conventions/require-data-testid.ts',
    direction: 'suppress',
    reason:
      'JSX handler props identified by /^on[A-Z]/. The React convention, but still a spelling test.',
  },
  {
    file: 'eslint-plugin-maintainability/src/rules/maintainability/max-parameters.ts',
    direction: 'suppress',
    reason:
      'Component-vs-function told by /^[A-Z]/ on the declaration name. The JSX convention.',
  },
  {
    file: 'eslint-plugin-modularity/src/rules/ddd-anemic-domain-model.ts',
    direction: 'report',
    reason:
      'Eight .includes() calls against repository|service|api|client|dao to decide what a class is. The heaviest name inference in the ecosystem and the first to fix.',
  },
  {
    file: 'eslint-plugin-modularity/src/rules/no-external-api-calls-in-utils.ts',
    direction: 'report',
    reason:
      'Method list filtered by .includes(".") to split bare names from member paths. Shape, not vocabulary, but the detector cannot tell.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/performance/no-unnecessary-rerenders.ts',
    direction: 'suppress',
    reason: 'Component-ness from /^[A-Z]/. The JSX convention.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/no-unknown-property.ts',
    direction: 'suppress',
    reason:
      'Host-vs-component by /^[a-z]/ and custom elements by a hyphen. Both are the language and HTML specs, not a vocabulary.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/display-name.ts',
    direction: 'report',
    reason:
      'With `ignoreTranspilerName`, an object method is a component when its key is PascalCase and it returns JSX. The JSX convention, as in eslint-plugin-react.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/jsx-no-undef.ts',
    direction: 'suppress',
    reason:
      'An intrinsic element (<div />) is told from a component by /^[a-z]/: the JSX spec, which compiles it to a string rather than a binding.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/jsx-pascal-case.ts',
    direction: 'suppress',
    reason:
      'An intrinsic element (<div />) is told from a component by /^[a-z]/: the JSX spec, which compiles it to a string rather than a binding. The same test eslint-plugin-react uses.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/require-readonly-props.ts',
    direction: 'suppress',
    reason: 'Component-ness from /^[A-Z]/. The JSX convention.',
  },
  {
    file: 'eslint-plugin-react-features/src/rules/react/require-optimization.ts',
    direction: 'suppress',
    reason: 'Component-ness from /^[A-Z]/. The JSX convention.',
  },
  // ═══════════════════════════════════════════════════════════════════════
  // Surfaced 2026-08-25 when the REGEX detector landed. A list of patterns
  // tested against a name — `P.some((p) => p.test(name))` — is a dictionary
  // lookup on a spelling exactly as much as `WORDS.some((w) => name.includes(w))`
  // is; only the matcher differs, and this gate could not see the difference.
  //
  // Three React rules shipped the defect through that hole before it closed.
  // `hooks-exhaustive-deps` decided which values were "stable" from
  // `/^set[A-Z]/`, `/dispatch/i` and `/Ref$/`, which reported real refs whose
  // names did not fit AND silently exempted reactive values whose names did.
  //
  // Registered so the list is tracked, not so it is accepted. Two below are
  // worth reading twice:
  //
  //   `/error|err|e|exception/i` — the `e` alternative matches ANY identifier
  //   containing the letter, so the test is very close to always true.
  //
  //   `/^(safe|sanitized|validated|clean)/i` — SUPPRESSES on a prefix. Name a
  //   tainted variable `cleanPath` and the finding disappears. CLAUDE.md
  //   schedules `report` entries first, but this one costs a real detection.
  // ═══════════════════════════════════════════════════════════════════════
  {
    file: 'eslint-plugin-browser-security/src/rules/no-innerhtml/index.ts',
    direction: 'report',
    reason:
      'Document-ness matched by regex on the object name. Needs scope resolution to the DOM global.',
  },
  {
    file: 'eslint-plugin-browser-security/src/rules/no-unsafe-inline-csp/index.ts',
    direction: 'report',
    reason:
      'JSX attribute name matched by regex. Exact membership would do — the attribute set is closed.',
  },
  {
    file: 'eslint-plugin-lambda-security/src/rules/no-env-logging/index.ts',
    direction: 'report',
    reason:
      'Logger-ness matched by /log(ger)?/i on an identifier. Needs the import or call target as evidence.',
  },
  {
    file: 'eslint-plugin-lambda-security/src/rules/no-error-swallowing/index.ts',
    direction: 'report',
    reason:
      'Response-shape keys matched by regex. Closed set — exact membership is available.',
  },
  {
    file: 'eslint-plugin-lambda-security/src/rules/no-secrets-in-env/index.ts',
    direction: 'report',
    reason:
      'Config-ness matched by /env|config|settings/i on a declaration name.',
  },
  {
    file: 'eslint-plugin-nestjs-security/src/rules/no-exposed-private-fields/index.ts',
    direction: 'report',
    reason:
      'Class role inferred from a name suffix (Entity|Model|Schema|…). Needs the decorator as evidence.',
  },
  {
    file: 'eslint-plugin-node-security/src/rules/no-arbitrary-file-access/index.ts',
    direction: 'suppress',
    reason:
      'Withholds on /^(safe|sanitized|validated|clean)/i. Naming a tainted variable cleanPath hides the finding — this one costs recall.',
  },
  {
    file: 'eslint-plugin-node-security/src/rules/no-buffer-overread/index.ts',
    direction: 'report',
    reason:
      'Buffer methods matched by /^(?:read|write)[A-Z]/. The API surface is closed and the rule already has DEFAULT_BUFFER_METHODS — exact membership is right there.',
  },
  {
    file: 'eslint-plugin-node-security/src/rules/no-unsafe-buffer-alloc/index.ts',
    direction: 'suppress',
    reason:
      'Withholds on /^(read|len|size|count|decode|parse)/i against a name. Costs recall the same way the file-access one does.',
  },
  {
    file: 'eslint-plugin-node-security/src/rules/no-math-random-crypto/index.ts',
    direction: 'report',
    reason:
      'functionNameSuggestsCrypto tests CRYPTO_FUNCTION_PATTERNS against a function name — its own doc comment says "the name says this function builds a security value". Reports on a spelling; needs the call target.',
  },
  {
    // OVER-INCLUSION from the pre-existing name-binding heuristic, not the
    // regex detector: `const text = node.properties.find(p => p.key.name === 'text')`
    // mentions `.name` in its initializer, so `text` is treated as holding a
    // spelling when it holds a Property node. The patterns then test SQL
    // statement content, which is not this defect class.
    file: 'eslint-plugin-postgresql-security/src/rules/no-transaction-on-pool/index.ts',
    direction: 'report',
    reason:
      'NOT name inference — the patterns test SQL text, and `text` is a Property node. Registered as a known over-inclusion.',
  },
  // ═══════════════════════════════════════════════════════════════════════
  // Surfaced 2026-08-16 when the vocabulary detector closed the helper blind
  // spot. These were ALWAYS here — the gate could not see them because the
  // substring test sits behind a word list rather than next to a `.name`.
  // Registered so the list is tracked, not so it is accepted: every `report`
  // entry below is a false positive waiting to reach a user, and CLAUDE.md
  // schedules them ahead of the `suppress` ones.
  // ═══════════════════════════════════════════════════════════════════════
  // The remaining vercel-ai-security rules share one helper shape: a list of AI
  // SDK entry points substring-matched against a callee to decide "is this an AI
  // call". They are grouped here because they need ONE fix — resolve the import
  // from `ai` / `@ai-sdk/*` once, in a shared util, the way node-security now
  // resolves child_process — not seven separate patches.
  // ── direction: report — a wrong guess ships a false positive ──────────
  {
    file: 'eslint-plugin-secure-coding/src/rules/no-hardcoded-session-tokens/index.ts',
    direction: 'report',
    reason:
      'varName.includes("session"|"token") plus a literal. This is the no-timing-unsafe-compare ' +
      'shape exactly: the name carries the whole claim, and the literal it is compared against ' +
      'is never examined for whether it is actually a credential.',
  },
  {
    file: 'eslint-plugin-secure-coding/src/rules/no-format-string-injection/index.ts',
    direction: 'report',
    reason:
      'varName.includes("format"|"template"|"pattern") to decide a value is a format string. ' +
      'The rule has a real sink path; this branch bypasses it.',
  },
  {
    file: 'eslint-plugin-lambda-security/src/rules/no-hardcoded-credentials-sdk/index.ts',
    direction: 'report',
    reason:
      'node.id.name.toLowerCase().includes("credential") is the sole basis for the finding.',
  },
  {
    file: 'eslint-plugin-node-security/src/rules/no-zip-slip/index.ts',
    direction: 'report',
    reason:
      'varName.includes("entry"|"file"|"path") to identify an archive entry. Also carries a ' +
      'suppress-direction site (safeLibraries) — the report direction is the one that matters.',
  },
  {
    file: 'eslint-plugin-express-security/src/rules/require-rate-limiting/index.ts',
    direction: 'report',
    reason:
      'calleeName.includes(pattern) against a rate-limiter vocabulary. Promoted to error under ' +
      '#517, which raises the cost of a wrong guess here — first candidate for resolution work.',
  },
  {
    file: 'eslint-plugin-secure-coding/src/rules/no-xpath-injection/index.ts',
    direction: 'report',
    reason:
      'varName.includes("req"|"request"|"query"|"params"|"input"|"user"|"search") standing in ' +
      'for taint. `req` matches `requiredFields` and `prereqList`; `user` matches `userAgent`. ' +
      'The rule was rebuilt around a real XPath sink in #490 and its concatenation branch now ' +
      'gates correctly — this taint arm is the last part still reasoning from spelling.',
  },

  // ── direction: suppress — a wrong guess costs a detection, silently ───
  {
    file: 'eslint-plugin-express-security/src/rules/no-missing-cors-check/index.ts',
    direction: 'suppress',
    reason:
      'Same trustedLibraries suppression as its browser-security twin; the two are near-duplicates.',
  },
  {
    file: 'eslint-plugin-express-security/src/rules/require-csrf-protection/index.ts',
    direction: 'suppress',
    reason:
      'name.includes("csrf"|"csurf") to conclude CSRF middleware is present. A variable named ' +
      '`csrfDisabled` satisfies it, which is the inversion of the intended meaning.',
  },
  {
    file: 'eslint-plugin-secure-coding/src/rules/no-graphql-injection/index.ts',
    direction: 'suppress',
    reason:
      'trustedGraphqlLibraries substring-matched against a callee name to withhold a finding.',
  },
  {
    file: 'eslint-plugin-secure-coding/src/rules/no-directive-injection/index.ts',
    direction: 'suppress',
    reason:
      'callee.object.name.toLowerCase().includes("purify") to treat a value as sanitised. ' +
      '`notPurifiedYet` qualifies as sanitised.',
  },
];

export interface Violation {
  file: string;
  sites: Site[];
}

export interface NameInferenceReport {
  /** Unregistered rules matching a name by substring — hard failures. */
  violations: Violation[];
  /** Registry entries whose sites are gone; delete the entry. */
  staleRegistry: string[];
  filesScanned: number;
  registered: number;
}

export function checkNameInference(
  files: { file: string; source: string }[],
  registry: RegistryEntry[] = REGISTERED,
): NameInferenceReport {
  const registered = new Set(registry.map((r) => r.file));
  const withSites = new Set<string>();
  const violations: Violation[] = [];

  for (const { file, source } of files) {
    const sites = findNameSubstringSites(source);
    if (sites.length === 0) continue;
    withSites.add(file);
    if (!registered.has(file)) violations.push({ file, sites });
  }

  const staleRegistry = registry
    .filter((r) => !withSites.has(r.file))
    .map((r) => `${r.file} — no name-substring sites left; delete the entry`);

  return {
    violations,
    staleRegistry,
    filesScanned: files.length,
    registered: registry.length,
  };
}

/**
 * Every file a name-substring check can live in.
 *
 * `src/utils` is scanned as well as `src/rules`, because a shared helper is exactly
 * where this class hides. Moving `.includes('encrypt')` out of two rule files and into
 * `utils/credential-evidence.ts` made both registry entries read as paid while the
 * substring match — and the `decrypt` overlap it carried — was still shipping. The gate
 * reported the debt cleared because it could no longer see it, which is the failure mode
 * this ratchet exists to prevent.
 */
function ruleSources(): { file: string; source: string }[] {
  const files: { file: string; source: string }[] = [];
  if (!fs.existsSync(PACKAGES_DIR)) return files;

  const add = (entry: string): void => {
    if (!fs.existsSync(entry)) return;
    files.push({
      file: path.relative(PACKAGES_DIR, entry),
      source: fs.readFileSync(entry, 'utf8'),
    });
  };

  // EVERY .ts under src/rules, at any depth — not just `<rule>/index.ts`.
  //
  // The previous version added exactly that one path per top-level entry, so a
  // rule laid out as a flat file was never read. That was not a rare shape:
  // 207 rule files against 272 scanned, nearly half the ecosystem, including
  // every rule under a category directory —
  // `rules/react/hooks-exhaustive-deps.ts`,
  // `rules/conventions/analytics-event-naming.ts`, and 205 more.
  //
  // It is why `hooks-exhaustive-deps` shipped `/^set[A-Z]/`, `/dispatch/i` and
  // `/Ref$/` deciding which React values were "stable". The gate did not miss
  // the pattern; it never opened the file. A gate reporting 272 rules clean
  // while 207 go unread is worse than no gate, because the green tick is read
  // as coverage.
  const walkRules = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkRules(full);
        continue;
      }
      if (!entry.name.endsWith('.ts')) continue;
      if (/\.(test|spec|d)\.ts$/.test(entry.name)) continue;
      add(full);
    }
  };

  for (const plugin of fs.readdirSync(PACKAGES_DIR)) {
    const rulesDir = path.join(PACKAGES_DIR, plugin, 'src', 'rules');
    if (fs.existsSync(rulesDir)) walkRules(rulesDir);

    const utilsDir = path.join(PACKAGES_DIR, plugin, 'src', 'utils');
    if (!fs.existsSync(utilsDir)) continue;
    for (const util of fs.readdirSync(utilsDir)) {
      if (!util.endsWith('.ts') || util.endsWith('.test.ts')) continue;
      add(path.join(utilsDir, util));
    }
  }
  return files;
}

function main(): void {
  const quiet = process.argv.includes('--quiet');
  const list = process.argv.includes('--list');
  const sources = ruleSources();
  const { violations, staleRegistry, filesScanned, registered } =
    checkNameInference(sources);

  if (list) {
    for (const { file, source } of sources) {
      const sites = findNameSubstringSites(source);
      if (!sites.length) continue;
      console.log(`\n${file}`);
      for (const s of sites) console.log(`  ${s.line}: ${s.text}`);
    }
  }

  if (violations.length === 0 && staleRegistry.length === 0) {
    if (!quiet) {
      console.log(
        `✅ ${filesScanned} rule(s) scanned — no new name-substring inference. ` +
          `${registered} known site(s) registered as debt.`,
      );
    }
    process.exit(0);
  }

  if (violations.length > 0) {
    console.error(
      `❌ ${violations.length} rule(s) test an identifier's spelling by substring:\n`,
    );
    for (const v of violations) {
      console.error(`  - ${v.file}`);
      for (const s of v.sites) console.error(`      ${s.line}: ${s.text}`);
    }
    console.error('');
    console.error(
      '  A name is not a type. `propName.includes("phone")` matches `phoneBookLength`,',
    );
    console.error(
      '  and `name.includes("react")` matches `preact` — a real package, and a real',
    );
    console.error(
      '  finding we shipped. Resolve the identifier to an import, a call target or a',
    );
    console.error('  value before reporting on it.');
    console.error('');
    console.error(
      '  Exact membership (`NAMES.has(node.name)`) is NOT this and does not need',
    );
    console.error(
      '  registering. If the substring test is genuinely correct here, add the rule to',
    );
    console.error(
      '  REGISTERED in scripts/lint-name-inference.ts with its direction and the reason.\n',
    );
  }

  if (staleRegistry.length > 0) {
    console.error(
      `❌ ${staleRegistry.length} stale registry entr(ies) — the debt was paid, the record wasn't:\n`,
    );
    for (const s of staleRegistry) console.error(`  - ${s}`);
    console.error('');
  }

  process.exit(1);
}

if (import.meta.url === url.pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
