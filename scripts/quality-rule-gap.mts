#!/usr/bin/env tsx
/**
 * quality-rule-gap.mts — maps every eslint-plugin-unicorn, eslint-plugin-sonarjs and
 * eslint-plugin-promise rule to ours and writes docs/intents/quality-rule-gap/gap-list.md.
 *
 * A competitor rule is:
 *   covered  — one of our rules has the same name, or MAP says so
 *   partial  — MAP names a rule of ours that catches part of it
 *   core     — ESLint core (or a core option) already does it: not our gap
 *   style    — formatting prettier owns, or a pure naming/style preference
 *   types    — the competitor needs type information (docs/RULE_AUTHORING, type-unaware policy)
 *   framework— test runners, AWS CDK, Vue, Angular, jQuery: outside our quality plugins
 *   skipped  — not worth porting, with a reason a customer would accept (e.g. obsolete on every
 *              supported runtime)
 *   missing  — none of the above
 *
 * Re-run after shipping rules: same-name matches update by themselves.
 *   npx tsx scripts/quality-rule-gap.mts            # rewrite gap-list.md
 *   npx tsx scripts/quality-rule-gap.mts --summary  # print the counts only
 */
import fs from 'node:fs';
import path from 'node:path';

type Status =
  | 'covered'
  | 'partial'
  | 'core'
  | 'style'
  | 'types'
  | 'framework'
  | 'skipped'
  | 'missing';
const ROOT = process.cwd();
const OUT = path.join(ROOT, 'docs/intents/quality-rule-gap/gap-list.md');

// `<status>:<our rule ids | reason>`; unlisted rules fall to name match, the
// competitor's requiresTypeChecking flag, then `missing`.
const MAP: Record<string, string> = {
  'sonarjs/vitest-mock-at-module-scope':
    'covered:test-quality/no-nested-vitest-mock',
  'sonarjs/testing-library-query-assertion':
    'covered:test-quality/no-mismatched-presence-query',
  'sonarjs/testing-library-prefer-query-by-disappearance':
    'covered:test-quality/no-invalid-disappearance-query',
  'sonarjs/test-check-exception':
    'covered:test-quality/no-unspecific-exception-assertion',
  'sonarjs/synchronous-suite-callback':
    'covered:test-quality/no-async-suite-callback',
  'sonarjs/synchronous-exception-assertions':
    'covered:test-quality/no-unthrowable-exception-assertion',
  'sonarjs/stable-tests': 'covered:test-quality/no-test-retries',
  'sonarjs/prefer-specific-assertions':
    'covered:test-quality/prefer-specific-assertion',
  'sonarjs/prefer-cypress-should':
    'covered:test-quality/no-assertion-in-cypress-then',
  'sonarjs/parameterized-tests':
    'covered:test-quality/prefer-parameterized-tests',
  'sonarjs/no-trivial-assertions': 'covered:test-quality/no-trivial-assertion',
  'sonarjs/no-skipped-tests': 'covered:test-quality/no-unexplained-test-skip',
  'sonarjs/no-same-argument-assert':
    'covered:test-quality/no-self-comparison-assertion',
  'sonarjs/no-networkidle-wait': 'covered:test-quality/no-networkidle-wait',
  'sonarjs/no-interpolation-in-inline-snapshots':
    'covered:test-quality/no-interpolated-inline-snapshot',
  'sonarjs/no-incomplete-assertions':
    'covered:test-quality/no-incomplete-assertion',
  'sonarjs/no-incompatible-assertion-types':
    'covered:test-quality/no-incompatible-assertion-types',
  'sonarjs/no-forced-browser-interaction':
    'covered:test-quality/no-forced-ui-interaction',
  'sonarjs/no-fixed-wait-in-tests': 'covered:test-quality/no-fixed-wait',
  'sonarjs/no-exclusive-tests': 'covered:test-quality/no-exclusive-tests',
  'sonarjs/no-empty-test-title': 'covered:test-quality/no-empty-test-title',
  'sonarjs/no-empty-test-file': 'covered:test-quality/no-empty-test-file',
  'sonarjs/no-duplicate-test-title':
    'covered:test-quality/no-duplicate-test-title',
  'sonarjs/no-empty-parameterized-test-dataset':
    'covered:test-quality/no-empty-parameterized-test-dataset',
  'sonarjs/no-duplicate-parameterized-test-case':
    'covered:test-quality/no-duplicate-parameterized-test-case',
  'sonarjs/no-debug-commands-in-ui-tests':
    'covered:test-quality/no-ui-test-debug-command',
  'sonarjs/no-code-after-done': 'covered:test-quality/no-code-after-done',
  'sonarjs/inverted-assertion-arguments':
    'covered:test-quality/no-inverted-assertion-arguments',
  'sonarjs/hooks-before-test-cases':
    'covered:test-quality/require-hooks-before-test-cases',
  'unicorn/prefer-regexp-test': 'covered:modernization/prefer-regexp-test',
  'sonarjs/explicit-test-skip':
    'covered:test-quality/no-early-return-test-skip',
  'sonarjs/disabled-timeout': 'covered:test-quality/no-oversized-mocha-timeout',
  'sonarjs/composite-assertions': 'covered:test-quality/no-compound-assertion',
  'sonarjs/chai-determinate-assertion':
    'covered:test-quality/no-indeterminate-chai-assertion',
  'sonarjs/async-test-assertions':
    'covered:test-quality/no-unawaited-async-assertion',
  'sonarjs/assertions-in-tests': 'covered:test-quality/require-test-assertion',
  'sonarjs/assertions-in-test-cases':
    'covered:test-quality/no-assertion-outside-test',
  // ── unicorn ──
  'unicorn/no-redundant-comparison':
    'covered:maintainability/no-redundant-comparison',
  'unicorn/no-repeated-call-wrappers':
    'covered:maintainability/no-repeated-call-wrappers',
  'unicorn/no-unnecessary-array-flat-depth':
    'covered:maintainability/no-unnecessary-array-flat-depth',
  'unicorn/no-unnecessary-array-flat-map':
    'covered:maintainability/no-unnecessary-array-flat-map',
  'unicorn/no-unnecessary-array-splice-count':
    'covered:maintainability/no-unnecessary-array-splice-count',
  'unicorn/no-unnecessary-await':
    'covered:maintainability/no-unnecessary-await',
  'unicorn/no-unnecessary-boolean-comparison':
    'covered:maintainability/no-unnecessary-boolean-comparison',
  'unicorn/no-unnecessary-default-arguments':
    'covered:maintainability/no-unnecessary-default-arguments',
  'unicorn/no-unnecessary-fetch-options':
    'covered:maintainability/no-unnecessary-fetch-options',
  'unicorn/no-unnecessary-global-this':
    'covered:maintainability/no-unnecessary-global-this',
  'unicorn/no-unnecessary-nested-ternary':
    'covered:maintainability/no-unnecessary-nested-ternary',
  'unicorn/no-unnecessary-parameters':
    'covered:maintainability/no-unnecessary-parameters',
  'unicorn/no-unnecessary-polyfills':
    'covered:maintainability/no-unnecessary-polyfills',
  'unicorn/no-unnecessary-slice-end':
    'covered:maintainability/no-unnecessary-slice-end',
  'unicorn/no-unnecessary-splice':
    'covered:maintainability/no-unnecessary-splice',
  'unicorn/no-unnecessary-string-trim':
    'covered:maintainability/no-unnecessary-string-trim',
  'unicorn/no-unused-builtin-method-return':
    'covered:maintainability/no-unused-builtin-method-return',
  'unicorn/no-unused-iterator-helper':
    'covered:maintainability/no-unused-iterator-helper',
  'unicorn/no-unused-properties':
    'covered:maintainability/no-unused-properties',
  'unicorn/no-useless-boolean-cast':
    'covered:maintainability/no-useless-boolean-cast',
  'unicorn/no-useless-coercion': 'covered:maintainability/no-useless-coercion',
  'unicorn/no-useless-collection-argument':
    'covered:maintainability/no-useless-collection-argument',
  'unicorn/no-useless-compound-assignment':
    'covered:maintainability/no-useless-compound-assignment',
  'unicorn/no-useless-delete-check':
    'covered:maintainability/no-useless-delete-check',
  'unicorn/no-useless-error-capture-stack-trace':
    'covered:maintainability/no-useless-error-capture-stack-trace',
  'unicorn/no-useless-fallback-in-spread':
    'covered:maintainability/no-useless-fallback-in-spread',
  'unicorn/no-useless-iterator-to-array':
    'covered:maintainability/no-useless-iterator-to-array',
  'unicorn/no-useless-length-check':
    'covered:maintainability/no-useless-length-check',
  'unicorn/no-useless-logical-operand':
    'covered:maintainability/no-useless-logical-operand',
  'unicorn/no-useless-switch-case':
    'covered:maintainability/no-useless-switch-case',
  'unicorn/no-useless-spread': 'covered:maintainability/no-useless-spread',
  'unicorn/no-useless-template-literals':
    'covered:maintainability/no-useless-template-literals',
  'unicorn/no-useless-set-construction':
    'covered:maintainability/no-useless-set-construction',
  'sonarjs/no-small-switch': 'covered:maintainability/no-small-switch',
  'sonarjs/no-redundant-optional':
    'covered:maintainability/no-redundant-optional',
  'sonarjs/function-return-type':
    'covered:maintainability/function-return-type',
  'sonarjs/no-return-type-any': 'covered:maintainability/no-return-type-any',
  'sonarjs/no-selector-parameter':
    'covered:maintainability/no-selector-parameter',
  'sonarjs/no-useless-intersection':
    'covered:maintainability/no-useless-intersection',
  'unicorn/no-useless-recursion':
    'covered:maintainability/no-useless-recursion',
  'unicorn/no-instanceof-builtins': 'partial:modernization/no-instanceof-array',
  'unicorn/prefer-string-trim-start-end':
    'covered:modernization/prefer-string-trim-start-end',
  'unicorn/prefer-date-now': 'covered:modernization/prefer-date-now',
  'unicorn/prefer-await': 'covered:modernization/prefer-await',
  'unicorn/prefer-direct-iteration':
    'covered:modernization/prefer-direct-iteration',
  'unicorn/prefer-default-parameters':
    'covered:modernization/prefer-default-parameters',
  'unicorn/prefer-continue': 'covered:modernization/prefer-continue',
  'unicorn/prefer-combined-guards':
    'covered:modernization/prefer-combined-guards',
  'unicorn/prefer-classlist-toggle':
    'covered:modernization/prefer-classlist-toggle',
  'unicorn/prefer-boolean-return':
    'covered:modernization/prefer-boolean-return',
  'unicorn/prefer-block-statement-over-iife':
    'covered:modernization/prefer-block-statement-over-iife',
  'unicorn/prefer-blob-reading-methods':
    'covered:modernization/prefer-blob-reading-methods',
  'unicorn/prefer-array-some': 'covered:modernization/prefer-array-some',
  'unicorn/prefer-array-slice': 'covered:modernization/prefer-array-slice',
  'unicorn/prefer-array-last-methods':
    'covered:modernization/prefer-array-last-methods',
  'unicorn/prefer-array-iterable-methods':
    'covered:modernization/prefer-array-iterable-methods',
  'unicorn/prefer-array-index-of':
    'covered:modernization/prefer-array-index-of',
  'unicorn/prefer-array-from-range':
    'covered:modernization/prefer-array-from-range',
  'unicorn/prefer-array-from-map':
    'covered:modernization/prefer-array-from-map',
  'unicorn/prefer-array-from-async':
    'covered:modernization/prefer-array-from-async',
  'unicorn/prefer-array-flat-map':
    'covered:modernization/prefer-array-flat-map',
  'unicorn/prefer-array-flat': 'covered:modernization/prefer-array-flat',
  'unicorn/prefer-string-slice': 'covered:modernization/prefer-string-slice',
  'unicorn/throw-new-error': 'covered:modernization/throw-new-error',
  'unicorn/prefer-bigint-literals':
    'covered:modernization/prefer-bigint-literals',
  'unicorn/prefer-reflect-apply': 'covered:modernization/prefer-reflect-apply',
  'unicorn/new-for-builtins': 'covered:modernization/new-for-builtins',
  'unicorn/no-new-array': 'covered:modernization/no-new-array',
  'unicorn/prefer-math-trunc': 'covered:modernization/prefer-math-trunc',
  'unicorn/no-barrel-files': 'covered:import-next/no-barrel-file',
  'unicorn/no-magic-array-flat-depth': 'covered:conventions/no-magic-numbers',
  'unicorn/consistent-date-clone': 'covered:conventions/consistent-date-clone',
  'unicorn/consistent-empty-array-spread':
    'covered:conventions/consistent-empty-array-spread',
  'unicorn/consistent-json-file-read':
    'covered:conventions/consistent-json-file-read',
  'unicorn/consistent-optional-chaining':
    'covered:conventions/consistent-optional-chaining',

  'unicorn/no-document-cookie': 'covered:browser-security/no-document-cookie',
  'unicorn/no-javascript-url': 'covered:browser-security/no-javascript-url',
  'unicorn/no-unsafe-dom-html': 'covered:browser-security/no-innerhtml',
  'unicorn/require-post-message-target-origin':
    'covered:browser-security/no-postmessage-wildcard-origin',
  'unicorn/prefer-https': 'covered:browser-security/no-http-urls',
  'unicorn/no-ineffective-csp-directives':
    'covered:browser-security/no-ineffective-csp-directive',
  'unicorn/no-invalid-integrity':
    'covered:browser-security/no-invalid-sri-integrity',
  'unicorn/require-css-escape': 'covered:browser-security/require-css-escape',
  'unicorn/no-new-buffer': 'covered:node-security/no-deprecated-buffer',
  'unicorn/no-unsafe-sqlite-interpolation':
    'covered:sqlite-security/no-unsafe-query',
  'unicorn/prefer-template': 'covered:modernization/prefer-template-literal',
  'unicorn/comma-spacing': 'covered:conventions/comma-spacing',
  'unicorn/indent':
    'skipped:Prettier re-indents on save, so every report would duplicate the formatter',
  'unicorn/empty-brace-spaces': 'covered:conventions/empty-brace-spaces',
  'unicorn/number-literal-case': 'style:prettier',
  'unicorn/numeric-separators-style': 'style:formatting',
  'unicorn/template-indent': 'style:formatting',
  'unicorn/switch-case-braces': 'style:formatting',
  'unicorn/switch-case-break-position': 'style:formatting',
  'unicorn/escape-case': 'covered:conventions/escape-case',
  'unicorn/no-leading-empty-lines':
    'skipped:Prettier removes leading blank lines on save',
  'unicorn/single-line-block-comment-style': 'style:comment style',
  'unicorn/no-manually-wrapped-comments':
    'covered:conventions/no-manually-wrapped-comments',
  'unicorn/no-asterisk-prefix-in-documentation-comments':
    'covered:conventions/no-asterisk-prefix-in-documentation-comments',
  'unicorn/consistent-arrow-return-style':
    'covered:conventions/consistent-arrow-return-style',
  'unicorn/consistent-function-style':
    'covered:conventions/consistent-function-style',
  'unicorn/prefer-short-arrow-method': 'style:preference',
  'unicorn/text-encoding-identifier-case': 'style:spelling',
  'unicorn/no-zero-fractions': 'style:prettier',
  'unicorn/prefer-short-escape-sequences': 'style:spelling',
  'unicorn/prefer-unicode-code-point-escapes': 'style:spelling',
  'unicorn/consistent-template-literal-escape':
    'covered:conventions/consistent-template-literal-escape',
  'unicorn/require-spread-parentheses': 'style:prettier',
  'unicorn/key-name-casing':
    'skipped:upstream checks keys in data files only, which this plugin does not parse',
  'unicorn/consistent-tuple-labels':
    'covered:conventions/consistent-tuple-labels',
  'unicorn/consistent-export-decorator-position':
    'covered:conventions/consistent-export-decorator-position',
  'unicorn/relative-url-style': 'style:spelling',
  'unicorn/comment-content': 'covered:conventions/comment-content',
  'unicorn/string-content': 'style:configurable word list',
  'unicorn/name-replacements': 'covered:conventions/name-replacements',
  'unicorn/consistent-compound-words':
    'covered:conventions/consistent-compound-words',
  'unicorn/consistent-boolean-name':
    'covered:conventions/consistent-boolean-name',
  'unicorn/catch-error-name': 'covered:conventions/catch-error-name',
  'unicorn/id-match': 'core:id-match',
  'unicorn/no-loss-of-precision': 'core:no-loss-of-precision',
  'unicorn/logical-assignment-operators': 'core:logical-assignment-operators',
  'unicorn/operator-assignment': 'core:operator-assignment',
  'unicorn/no-negated-condition': 'core:no-negated-condition',
  'unicorn/no-useless-concat': 'covered:maintainability/no-useless-concat',
  'unicorn/no-useless-else': 'covered:maintainability/no-useless-else',
  'unicorn/prefer-else-if': 'core:no-lonely-if',
  'unicorn/no-this-outside-of-class': 'core:no-invalid-this',
  'unicorn/no-useless-override': 'covered:maintainability/no-useless-override',
  'unicorn/prefer-optional-catch-binding': 'core:no-unused-vars caughtErrors',
  'unicorn/no-chained-comparison':
    'core:no-constant-binary-expression (partly)',
  'unicorn/no-useless-catch': 'core:no-useless-catch',
  // ── sonarjs ──
  'sonarjs/no-identical-functions':
    'covered:maintainability/identical-functions',
  'sonarjs/no-nested-conditional': 'covered:maintainability/no-nested-ternary',
  'sonarjs/cyclomatic-complexity': 'core:complexity',
  'sonarjs/nested-control-flow':
    'covered:maintainability/nested-complexity-hotspots',
  'sonarjs/no-redundant-assignments':
    'covered:maintainability/no-redundant-assignment',
  'unicorn/isolated-functions':
    'covered:maintainability/no-outer-scope-in-isolated-function',
  'unicorn/max-nested-calls': 'covered:maintainability/max-nested-calls',
  'unicorn/no-duplicate-loops':
    'covered:maintainability/no-intermediate-array-in-for-of',
  'sonarjs/todo-tag': 'covered:conventions/no-todo-tag',
  'sonarjs/fixme-tag': 'covered:conventions/no-fixme-tag',
  'sonarjs/prefer-while': 'covered:modernization/prefer-while',
  'sonarjs/prefer-promise-shorthand':
    'covered:modernization/prefer-promise-shorthand',
  'sonarjs/no-global-this': 'covered:modernization/no-global-this',
  'sonarjs/no-hardcoded-passwords':
    'covered:secure-coding/no-hardcoded-credentials',
  'sonarjs/no-hardcoded-secrets':
    'covered:secure-coding/no-hardcoded-credentials',
  'sonarjs/hardcoded-secret-signatures':
    'covered:jwt-security/no-hardcoded-secret',
  'sonarjs/review-blockchain-mnemonic':
    'covered:secure-coding/no-hardcoded-credentials',
  'sonarjs/code-eval':
    'covered:browser-security/no-eval node-security/detect-eval-with-expression',
  'sonarjs/sql-queries': 'covered:postgresql-security/no-unsafe-query',
  'sonarjs/insecure-cookie':
    'covered:express-security/no-insecure-cookie-options',
  'sonarjs/cookie-no-httponly':
    'covered:browser-security/require-cookie-secure-attrs',
  'sonarjs/pseudo-random': 'covered:node-security/no-math-random-crypto',
  'sonarjs/file-uploads': 'covered:express-security/require-upload-size-limit',
  'sonarjs/xml-parser-xxe': 'covered:secure-coding/no-xxe-injection',
  'sonarjs/post-message':
    'covered:browser-security/require-postmessage-origin-check',
  'sonarjs/no-os-command-from-path':
    'covered:node-security/no-path-resolved-command',
  'sonarjs/file-permissions': 'covered:node-security/no-permissive-file-mode',
  'sonarjs/weak-ssl': 'covered:node-security/no-legacy-tls-version',
  'unicorn/no-unsafe-buffer-conversion':
    'types:needs the receiver type; the untyped fallback matches any .buffer member (not built)',
  'sonarjs/unverified-certificate':
    'covered:browser-security/no-disabled-certificate-validation',
  'sonarjs/unverified-hostname':
    'covered:browser-security/no-disabled-certificate-validation',
  'sonarjs/no-weak-keys': 'covered:node-security/no-short-key-size',
  'sonarjs/csrf': 'covered:express-security/require-csrf-protection',
  'sonarjs/production-debug': 'covered:operability/no-debug-code-in-production',
  'sonarjs/hashing': 'covered:node-security/no-weak-hash-algorithm',
  'sonarjs/cors': 'covered:express-security/no-permissive-cors',
  'sonarjs/link-with-target-blank':
    'covered:react-features/jsx-no-target-blank',
  'sonarjs/disabled-auto-escaping':
    'covered:secure-coding/no-disabled-template-escaping',
  'sonarjs/no-clear-text-protocols': 'covered:browser-security/no-http-urls',
  'sonarjs/publicly-writable-directories':
    'covered:node-security/no-hardcoded-tmp-path',
  'sonarjs/encryption-secure-mode': 'covered:node-security/no-ecb-mode',
  'sonarjs/no-weak-cipher': 'covered:node-security/no-weak-cipher-algorithm',
  'sonarjs/insecure-jwt-token': 'covered:jwt-security/no-algorithm-none',
  'sonarjs/x-powered-by': 'covered:express-security/no-x-powered-by-header',
  'sonarjs/content-length':
    'covered:express-security/require-express-body-parser-limits',
  'sonarjs/content-security-policy':
    'covered:browser-security/require-csp-headers',
  'sonarjs/no-mime-sniff':
    'covered:express-security/no-disabled-helmet-protections',
  'sonarjs/no-referrer-policy':
    'covered:express-security/no-disabled-helmet-protections',
  'sonarjs/strict-transport-security':
    'covered:express-security/require-strict-transport-security',
  'sonarjs/slow-regex': 'covered:secure-coding/no-redos-vulnerable-regex',
  'sonarjs/super-linear-regex':
    'covered:secure-coding/no-redos-vulnerable-regex',
  'sonarjs/dynamically-constructed-templates':
    'covered:secure-coding/no-template-injection',
  'sonarjs/deprecation': 'covered:import-next/no-deprecated',
  'sonarjs/no-implicit-dependencies':
    'covered:import-next/no-extraneous-dependencies',
  'sonarjs/no-wildcard-import': 'covered:import-next/no-namespace',
  'sonarjs/no-require-or-define':
    'covered:import-next/no-commonjs import-next/no-amd',
  'sonarjs/no-default-utility-imports':
    'partial:import-next/no-full-package-import',
  'sonarjs/no-ignored-exceptions': 'covered:maintainability/no-silent-errors',
  'sonarjs/no-identical-expressions':
    'covered:reliability/no-identical-operands',
  'unicorn/no-duplicate-logical-operands':
    'covered:reliability/no-identical-operands',
  'sonarjs/comma-or-logical-or-case':
    'covered:reliability/no-combined-case-values',
  'sonarjs/non-existent-operator':
    'covered:reliability/no-transposed-assignment-operator',
  'sonarjs/no-useless-increment':
    'covered:reliability/no-overwritten-increment',
  'sonarjs/no-unthrown-error': 'covered:reliability/no-unthrown-error',
  'sonarjs/future-reserved-words':
    'covered:reliability/no-future-reserved-word',
  'sonarjs/inconsistent-function-call':
    'covered:reliability/consistent-new-call',
  'sonarjs/no-duplicate-in-composite':
    'covered:reliability/no-duplicate-type-constituent',
  'sonarjs/no-floating-point-equality': 'covered:reliability/no-float-equality',
  'sonarjs/no-gratuitous-expressions':
    'covered:reliability/no-redundant-truthiness-check',
  'sonarjs/no-hardcoded-ip': 'covered:reliability/no-hardcoded-ip-address',
  'sonarjs/no-internal-api-use':
    'covered:reliability/no-node-modules-path-import',
  'sonarjs/redundant-type-aliases':
    'covered:reliability/no-redundant-type-alias',
  'sonarjs/stateful-regex': 'covered:reliability/no-stateful-global-regex',
  'unicorn/no-await-in-promise-methods':
    'covered:reliability/no-await-in-promise-combinator',
  'unicorn/no-single-promise-in-promise-methods':
    'covered:reliability/no-single-promise-combinator',
  'unicorn/no-invalid-remove-event-listener':
    'covered:reliability/no-inline-listener-removal',
  'unicorn/no-useless-promise-resolve-reject':
    'covered:maintainability/no-redundant-promise-wrap',
  'sonarjs/no-collapsible-if': 'covered:maintainability/prefer-merged-if',
  'sonarjs/no-all-duplicated-branches':
    'covered:reliability/no-all-identical-branches',
  'sonarjs/no-duplicated-branches':
    'covered:reliability/no-duplicate-branch-body',
  'unicorn/no-duplicate-if-branches':
    'covered:reliability/no-duplicate-branch-body',
  'sonarjs/no-element-overwrite': 'covered:reliability/no-overwritten-element',
  'sonarjs/no-case-label-in-switch': 'covered:reliability/no-label-in-switch',
  'unicorn/no-thenable': 'covered:reliability/no-then-property',
  'sonarjs/no-unused-collection':
    'covered:reliability/no-write-only-collection',
  'sonarjs/no-empty-collection': 'covered:reliability/no-empty-collection-read',
  'sonarjs/misplaced-loop-counter':
    'covered:reliability/no-mismatched-loop-counter',
  'sonarjs/prefer-single-boolean-return':
    'covered:maintainability/prefer-direct-boolean-return',
  'sonarjs/no-redundant-jump': 'covered:maintainability/no-redundant-jump',
  'sonarjs/no-same-line-conditional': 'covered:maintainability/no-same-line-if',
  'sonarjs/expression-complexity':
    'covered:maintainability/expression-complexity',
  'sonarjs/max-switch-cases': 'covered:maintainability/max-switch-cases',
  'sonarjs/no-duplicate-string': 'covered:maintainability/no-duplicate-string',
  'sonarjs/no-nested-assignment':
    'covered:maintainability/no-nested-assignment',
  'sonarjs/no-nested-functions': 'covered:maintainability/no-nested-functions',
  'sonarjs/no-nested-switch': 'covered:maintainability/no-nested-switch',
  'sonarjs/no-nested-template-literals':
    'covered:maintainability/no-nested-template-literals',
  'sonarjs/no-redundant-boolean':
    'covered:maintainability/no-redundant-boolean',
  'sonarjs/no-unenclosed-multiline-block':
    'covered:maintainability/no-misleading-unbraced-body',
  'sonarjs/no-invariant-returns':
    'covered:maintainability/no-same-value-returns',
  'unicorn/no-useless-continue': 'covered:maintainability/no-redundant-jump',
  'sonarjs/no-inverted-boolean-check':
    'covered:maintainability/no-negated-comparison',
  'unicorn/no-abusive-eslint-disable':
    'covered:conventions/no-blanket-eslint-disable',
  'unicorn/no-empty-file': 'covered:conventions/no-empty-file',
  'unicorn/no-useless-re-export': 'covered:conventions/no-useless-re-export',
  'unicorn/require-module-specifiers':
    'covered:conventions/require-module-specifiers',
  'unicorn/require-module-attributes':
    'covered:conventions/require-module-attributes',
  'unicorn/prefer-export-from': 'partial:conventions/prefer-export-from',
  'unicorn/custom-error-definition':
    'partial:conventions/custom-error-definition',
  'sonarjs/no-try-promise': 'covered:reliability/no-unhandled-promise',
  'sonarjs/null-dereference': 'covered:reliability/no-missing-null-checks',
  'sonarjs/aws-iam-all-privileges':
    'covered:lambda-security/no-overly-permissive-iam-policy',
  'sonarjs/aws-iam-all-resources-accessible':
    'covered:lambda-security/no-overly-permissive-iam-policy',
  'sonarjs/aws-iam-privilege-escalation':
    'covered:lambda-security/no-overly-permissive-iam-policy',
  'sonarjs/aws-iam-public-access':
    'covered:lambda-security/no-overly-permissive-iam-policy',
  'sonarjs/unused-import': 'covered:maintainability/unused-import',
  'sonarjs/no-useless-catch':
    'skipped:ESLint core no-useless-catch matches 10/10 upstream cases',
  'sonarjs/void-use': 'core:no-void',
  'sonarjs/max-lines': 'covered:maintainability/max-lines',
  'sonarjs/max-lines-per-function':
    'covered:maintainability/max-lines-per-function',
  'sonarjs/function-name': 'covered:conventions/function-name',
  'sonarjs/class-name': 'covered:conventions/class-name',
  'sonarjs/variable-name': 'covered:conventions/variable-name',
  'sonarjs/no-unused-vars': 'covered:maintainability/no-unused-vars',
  'sonarjs/no-unused-function-argument':
    'covered:maintainability/no-unused-function-argument',
  'sonarjs/no-fallthrough': 'core:no-fallthrough',
  'sonarjs/no-labels': 'core:no-labels',
  'sonarjs/label-position': 'core:no-labels',
  'sonarjs/no-parameter-reassignment': 'core:no-param-reassign',
  'sonarjs/function-inside-loop': 'core:no-loop-func',
  'sonarjs/no-variable-usage-before-declaration': 'core:no-use-before-define',
  'sonarjs/array-constructor': 'core:no-array-constructor',
  'sonarjs/bitwise-operators': 'core:no-bitwise',
  'sonarjs/no-function-declaration-in-block': 'core:no-inner-declarations',
  'sonarjs/no-primitive-wrappers': 'core:no-new-wrappers',
  'sonarjs/for-in': 'core:guard-for-in',
  'sonarjs/no-identical-conditions': 'core:no-dupe-else-if',
  'sonarjs/no-globals-shadowing': 'core:no-shadow-restricted-names',
  'sonarjs/no-built-in-override': 'core:no-global-assign',
  'sonarjs/for-loop-increment-sign': 'core:for-direction',
  'sonarjs/block-scoped-var': 'core:block-scoped-var',
  'sonarjs/no-implicit-global': 'core:no-implicit-globals',
  'sonarjs/no-delete-var': 'core:no-delete-var',
  'sonarjs/updated-const-var': 'core:no-const-assign',
  'sonarjs/arguments-usage': 'core:prefer-rest-params',
  'sonarjs/destructuring-assignment-syntax': 'core:prefer-destructuring',
  'sonarjs/generator-without-yield': 'core:require-yield',
  'sonarjs/no-reference-error': 'core:no-undef',
  'sonarjs/prefer-default-last': 'core:default-case-last',
  'sonarjs/no-empty-character-class': 'core:no-empty-character-class',
  'sonarjs/no-control-regex': 'core:no-control-regex',
  'sonarjs/no-regex-spaces': 'core:no-regex-spaces',
  'sonarjs/no-invalid-regexp': 'core:no-invalid-regexp',
  'sonarjs/no-misleading-character-class': 'core:no-misleading-character-class',
  'sonarjs/no-sonar-comments': 'covered:conventions/no-sonar-comments',
  'sonarjs/file-header': 'covered:conventions/file-header',
  'sonarjs/comment-regex': 'covered:conventions/comment-regex',
  'sonarjs/call-argument-line': 'covered:conventions/call-argument-line',
  'sonarjs/shorthand-property-grouping':
    'covered:conventions/shorthand-property-grouping',
  'sonarjs/arrow-function-convention':
    'covered:conventions/arrow-function-convention',
  'sonarjs/no-angular-bypass-sanitization':
    'covered:browser-security/no-angular-bypass-sanitization',
  'sonarjs/disabled-resource-integrity':
    'covered:browser-security/require-subresource-integrity',
  'sonarjs/no-vue-class-component': 'framework:Vue',
  'sonarjs/no-vue-mixins': 'framework:Vue',
  'sonarjs/no-mutate-reactive-state-in-updated-hook':
    'covered:react-features/no-unguarded-mutation-in-updated-hook',
  'sonarjs/prefer-native-jquery-alternative': 'framework:jQuery',
  'sonarjs/prefer-native-axios-alternative': 'framework:axios',
  'unicorn/no-xor-as-exponentiation': 'covered:reliability/no-xor-as-power',
  'unicorn/no-negation-in-equality-check':
    'covered:reliability/no-negated-equality-operand',
  'unicorn/no-misrefactored-assignment':
    'covered:reliability/no-repeated-compound-target',
  'unicorn/no-constant-zero-expression':
    'covered:reliability/no-always-zero-arithmetic',
  'unicorn/no-impossible-length-comparison':
    'covered:reliability/no-impossible-length-comparison',
  'sonarjs/updated-loop-counter':
    'covered:reliability/no-loop-counter-reassignment',
  'sonarjs/no-equals-in-for-termination':
    'covered:reliability/no-equality-loop-exit',
  'unicorn/no-boolean-sort-comparator':
    'covered:reliability/no-boolean-sort-comparator',
  'unicorn/no-array-fill-with-reference-type':
    'covered:reliability/no-shared-fill-reference',
  'unicorn/no-duplicate-set-values':
    'covered:reliability/no-duplicate-set-entry',
  'sonarjs/no-literal-call': 'covered:reliability/no-literal-call',
  'sonarjs/no-use-of-empty-return-value':
    'covered:reliability/no-void-result-use',
  'sonarjs/no-extra-arguments': 'covered:reliability/no-extra-arguments',
  'unicorn/no-invalid-character-comparison':
    'covered:reliability/no-impossible-char-comparison',
  'unicorn/no-multiple-promise-resolver-calls':
    'covered:reliability/no-double-promise-settle',
  'unicorn/no-accidental-bitwise-operator':
    'covered:reliability/no-accidental-bitwise-operator',
  'unicorn/no-return-array-push': 'covered:reliability/no-array-push-result',
  'unicorn/no-async-promise-finally':
    'covered:reliability/no-async-finally-callback',
  'unicorn/require-array-join-separator':
    'covered:reliability/require-join-separator',
  'unicorn/no-confusing-array-splice':
    'covered:reliability/no-confusing-array-splice',
  'unicorn/no-confusing-array-with':
    'covered:reliability/no-confusing-array-with',
  'unicorn/no-accessor-recursion': 'covered:reliability/no-accessor-recursion',
  'unicorn/no-array-concat-in-loop':
    'covered:reliability/no-array-concat-in-loop',
  'unicorn/no-array-method-this-argument':
    'partial:reliability/no-ignored-array-this-argument',
  'unicorn/no-array-callback-reference':
    'partial:reliability/no-array-callback-extra-params',
  'unicorn/no-array-sort': 'partial:reliability/no-shared-array-mutation',
  'unicorn/no-array-reverse': 'partial:reliability/no-shared-array-mutation',
  'unicorn/no-array-from-fill':
    'style:a performance preference; the shared-reference case is reliability/no-shared-fill-reference',
  'unicorn/no-array-front-mutation':
    'style:shift and unshift are correct, and amortised cheap on the engines we target',
  'unicorn/better-dom-traversing':
    'style:suggests equivalents that differ on text nodes; not a defect',
  'unicorn/no-double-comparison':
    'covered:reliability/no-combinable-comparison',
  'unicorn/require-number-to-fixed-digits-argument':
    'covered:reliability/require-to-fixed-digits',
  // Triage for ranks 21–40 (2026-12-13): out of scope for a quality plugin.
  'unicorn/class-reference-in-static-methods':
    'covered:conventions/class-reference-in-static-methods',
  'unicorn/consistent-class-member-order':
    'covered:conventions/consistent-class-member-order',
  'unicorn/consistent-conditional-object-spread':
    'covered:conventions/consistent-conditional-object-spread',
  'unicorn/consistent-destructuring':
    'covered:conventions/consistent-destructuring',
  'unicorn/default-export-style': 'covered:conventions/default-export-style',
  'unicorn/explicit-length-check': 'covered:conventions/explicit-length-check',
  'unicorn/iteration-fallback-style':
    'covered:conventions/iteration-fallback-style',
  'unicorn/no-array-reduce': 'covered:conventions/no-array-reduce',
  'unicorn/no-for-each': 'covered:conventions/no-for-each',
  'unicorn/no-keyword-prefix': 'covered:conventions/no-keyword-prefix',
  'unicorn/no-null': 'covered:conventions/no-null',
  'unicorn/no-await-expression-member':
    'covered:conventions/no-await-expression-member',
  'unicorn/no-unreadable-array-destructuring':
    'covered:conventions/no-unreadable-array-destructuring',
  'unicorn/no-unreadable-object-destructuring': 'style:readability preference',
  'unicorn/no-unreadable-new-expression': 'style:readability preference',
  'unicorn/no-unreadable-for-of-expression':
    'covered:conventions/no-unreadable-for-of-expression',
  'unicorn/prefer-identifier-import-export-specifiers': 'style:preference',
  'unicorn/prefer-literal-ascii': 'style:string escapes',
  'unicorn/prefer-string-raw': 'style:string escapes',
  'unicorn/prefer-type-literal-last': 'style:type ordering',
  'unicorn/prefer-single-object-destructuring': 'style:preference',
  'unicorn/prefer-ternary': 'style:preference',
  'unicorn/prefer-logical-operator-over-ternary': 'style:preference',
  'unicorn/prefer-switch': 'style:preference',
  'unicorn/prefer-then-catch': 'style:preference',
  'unicorn/explicit-timer-delay': 'covered:conventions/explicit-timer-delay',
  'unicorn/consistent-assert': 'covered:test-quality/no-bare-assert-call',
  'unicorn/no-this-assignment': 'covered:conventions/no-this-assignment',
  'unicorn/prefer-simple-condition-first': 'style:operand order',
  'unicorn/no-typeof-undefined': 'covered:conventions/no-typeof-undefined',
  'unicorn/no-useless-undefined': 'style:preference',
  'unicorn/prefer-unary-minus': 'style:preference',
  'unicorn/prefer-class-fields': 'style:preference',
  'unicorn/no-static-only-class': 'covered:conventions/no-static-only-class',
  'unicorn/dom-node-dataset': 'covered:conventions/dom-node-dataset',
  'unicorn/require-frontmatter-fields': 'framework:Markdown',
  'sonarjs/bool-param-default': 'covered:conventions/bool-param-default',
  'sonarjs/declarations-in-global-scope':
    'covered:conventions/declarations-in-global-scope',
  'sonarjs/elseif-without-else': 'covered:conventions/elseif-without-else',
  'sonarjs/file-name-differ-from-class':
    'covered:conventions/file-name-differ-from-class',
  'sonarjs/max-union-size': 'covered:conventions/max-union-size',
  'sonarjs/no-nested-incdec': 'covered:conventions/no-nested-incdec',
  'sonarjs/no-undefined-assignment':
    'covered:conventions/no-undefined-assignment',
  'sonarjs/public-static-readonly':
    'covered:conventions/public-static-readonly',
  'sonarjs/use-type-alias': 'covered:conventions/use-type-alias',
  'sonarjs/too-many-break-or-continue-in-loop':
    'covered:conventions/too-many-break-or-continue-in-loop',
  'sonarjs/prefer-object-literal': 'covered:conventions/prefer-object-literal',
  'sonarjs/avoid-mutating-nested-properties-of-shallow-clones':
    'framework:lodash',
  'sonarjs/memoize-cache-key':
    'covered:react-features/require-memoize-cache-key',
  'sonarjs/no-debounce-throttle-in-render':
    'covered:react-features/no-debounce-in-render',
  'sonarjs/no-hook-setter-in-body':
    'covered:react-features/no-state-set-during-render',
  'sonarjs/no-useless-react-setstate':
    'covered:react-features/no-set-state-to-current-value',
  'sonarjs/no-uniq-key': 'covered:react-features/no-generated-jsx-key',
  'sonarjs/links-identical-texts-different-targets':
    'covered:react-a11y/no-conflicting-link-text',
  'sonarjs/no-table-as-layout': 'covered:react-a11y/no-layout-table',
  'sonarjs/object-alt-content': 'covered:react-a11y/alt-text',
  'sonarjs/table-header': 'covered:react-a11y/no-headerless-table',
  'sonarjs/table-header-reference':
    'covered:react-a11y/no-broken-header-reference',
  'sonarjs/no-mixed-completion-style':
    'covered:test-quality/no-async-test-with-done',
  'sonarjs/no-session-cookies-on-static-assets':
    'covered:express-security/no-session-cookies-on-static-assets',
  'sonarjs/session-regeneration':
    'covered:express-security/session-regeneration',
  'sonarjs/constructor-for-side-effects': 'core:no-new',
  'sonarjs/no-dead-store': 'covered:maintainability/no-dead-store',
  'sonarjs/dompurify-unsafe-config':
    'covered:browser-security/no-unsafe-dompurify-config',
  'sonarjs/prefer-read-only-props':
    'covered:react-features/require-readonly-props',
  'sonarjs/jsx-no-leaked-render':
    'covered:react-features/no-leaked-number-render',
  // ── promise ──
  'promise/catch-or-return': 'covered:reliability/no-unhandled-promise',
  'promise/no-return-wrap': 'covered:maintainability/no-redundant-promise-wrap',
  'promise/no-multiple-resolved':
    'covered:reliability/no-double-promise-settle',
  'promise/always-return': 'covered:reliability/require-then-return',
  'promise/no-nesting': 'covered:reliability/no-nested-then',
  'promise/no-return-in-finally':
    'covered:reliability/no-finally-callback-return',
  'promise/avoid-new': 'covered:reliability/no-new-promise',
  'promise/no-new-statics': 'covered:reliability/no-new-promise-static',
  'promise/param-names': 'covered:reliability/promise-executor-param-names',
  'promise/spec-only': 'covered:reliability/no-nonstandard-promise-method',
  'promise/valid-params': 'covered:reliability/valid-promise-method-args',
  'promise/no-native':
    'skipped:flags `Promise` used without a polyfill import, a pre-ES2015 check: every supported runtime ships a native Promise',
  'unicorn/no-array-sort-for-min-max':
    'covered:reliability/no-array-sort-for-min-max',
  'unicorn/no-array-splice': 'covered:reliability/no-array-splice',
  // partial: `.values()`, `.entries()` and `.matchAll()` on an unknown receiver may return an array, so only a proven iterator is reported.
  'unicorn/no-async-iterator-callback':
    'partial:reliability/no-async-iterator-callback',
  'unicorn/no-blob-to-file': 'covered:reliability/no-blob-to-file',
  'unicorn/no-break-in-nested-loop':
    'covered:reliability/no-break-in-nested-loop',
  // partial: a `toDataURL()` receiver is reported only when proven to be a canvas; charts and signature pads have the method too.
  'unicorn/no-canvas-to-image': 'partial:reliability/no-canvas-to-image',
  // partial: a computed key is left alone when one of its branches may name a real method.
  'unicorn/no-collection-bracket-access':
    'partial:reliability/no-collection-bracket-access',
  // partial: a string literal stays a string whatever a JSDoc comment claims.
  'unicorn/no-computed-property-existence-check':
    'partial:reliability/no-computed-property-existence-check',
  'unicorn/no-conflicting-constraints':
    'covered:reliability/no-conflicting-constraints',
  'unicorn/no-declarations-before-early-exit':
    'covered:reliability/no-declarations-before-early-exit',
  'unicorn/no-error-property-assignment':
    'covered:reliability/no-error-property-assignment',
  'unicorn/no-exports-in-scripts': 'covered:reliability/no-exports-in-scripts',
  // partial: loops over values with no `Symbol.iterator`, or that call, tag or delete `items[i]`, cannot become `for…of` safely.
  'unicorn/no-for-loop': 'partial:reliability/no-for-loop',
  'unicorn/no-global-object-property-assignment':
    'covered:reliability/no-global-object-property-assignment',
  // partial: no fix is offered where folding the write into the initializer would change what runs (another binding, a condition, an accessor).
  'unicorn/no-immediate-mutation': 'partial:reliability/no-immediate-mutation',
  'unicorn/no-incomplete-accessor-override':
    'covered:reliability/no-incomplete-accessor-override',
  'unicorn/no-incorrect-query-selector':
    'covered:reliability/no-incorrect-query-selector',
  // partial: an undeclared `{name}` may be a URI template or an ICU message.
  'unicorn/no-incorrect-template-string-interpolation':
    'partial:reliability/no-incorrect-template-string-interpolation',
  'unicorn/no-invalid-argument-count':
    'covered:reliability/no-invalid-argument-count',
  // partial: uppercase spellings such as `DISABLED` behave the same in HTML.
  'unicorn/no-invalid-boolean-attribute-value':
    'partial:reliability/no-invalid-boolean-attribute-value',
  'unicorn/no-invalid-dom-token': 'covered:reliability/no-invalid-dom-token',
  'unicorn/no-invalid-fetch-options':
    'covered:reliability/no-invalid-fetch-options',
  // partial: only values that select nothing are reported, not case, spacing or duplicate variants; HTML files are not checked.
  'unicorn/no-invalid-file-input-accept':
    'partial:reliability/no-invalid-file-input-accept',
  'unicorn/no-invalid-intl-options':
    'covered:reliability/no-invalid-intl-options',
  // partial: an `as const satisfies` descriptor behind a non-null assertion is not followed.
  'unicorn/no-invalid-property-descriptor':
    'partial:reliability/no-invalid-property-descriptor',
  'unicorn/no-invalid-response-options':
    'covered:reliability/no-invalid-response-options',
  'unicorn/no-invalid-style-set-property':
    'covered:reliability/no-invalid-style-set-property',
  // partial: a generic call written in a `.js` file parses as comparisons.
  'unicorn/no-invalid-temporal-arithmetic':
    'partial:reliability/no-invalid-temporal-arithmetic',
  // partial: a function that redeclares the `URL` type is not followed.
  'unicorn/no-invalid-url-protocol-comparison':
    'partial:reliability/no-invalid-url-protocol-comparison',
};
// Test-runner and AWS CDK rules are matched by pattern, not listed one by one.
const FRAMEWORK_PATTERNS: [RegExp, string][] = [
  [/^sonarjs\/aws-/, 'AWS CDK'],
  [
    /^sonarjs\/(no-skipped-tests|no-empty-test-file|assertions-in-tests|no-fixed-wait-in-tests|no-incomplete-assertions|inverted-assertion-arguments|no-same-argument-assert|prefer-specific-assertions|no-trivial-assertions|test-check-exception|stable-tests|parameterized-tests|no-code-after-done|disabled-timeout|chai-determinate-assertion|no-exclusive-tests|no-duplicate-test-title|async-test-assertions|no-empty-test-title|hooks-before-test-cases|no-forced-browser-interaction|assertions-in-test-cases|synchronous-suite-callback|no-debug-commands-in-ui-tests|no-interpolation-in-inline-snapshots|explicit-test-skip|no-empty-parameterized-test-dataset|testing-library-query-assertion|synchronous-exception-assertions|composite-assertions|no-duplicate-parameterized-test-case|testing-library-prefer-query-by-disappearance|prefer-cypress-should|vitest-mock-at-module-scope|no-networkidle-wait|no-incompatible-assertion-types)$/,
    'test runner',
  ],
];

type Rule = { id: string; desc: string; tc: boolean; rec: boolean };
type Row = Rule & { status: Status; ours: string };

async function load(pkg: string, prefix: string): Promise<Rule[]> {
  const plugin = (await import(pkg)).default as { rules: Record<string, any> };
  return Object.entries(plugin.rules)
    .filter(([, r]) => !r.meta?.deprecated)
    .map(([k, r]) => ({
      id: `${prefix}/${k}`,
      desc: String(r.meta?.docs?.description ?? '')
        .replace(/\[([^\]]+)\]\[\]/g, '$1') // upstream reference links have no definition here
        .replace(/\|/g, '\\|'),
      tc: Boolean(r.meta?.docs?.requiresTypeChecking),
      rec: Boolean(r.meta?.docs?.recommended),
    }));
}

const manifest = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, 'apps/docs/src/data/rules-manifest.json'),
    'utf8',
  ),
);
const ours = new Map<string, string[]>();
for (const r of manifest.rules) {
  if (r.deprecated) continue;
  ours.set(r.rule, [...(ours.get(r.rule) ?? []), r.id]);
}

const ourIds = new Set(manifest.rules.map((r: { id: string }) => r.id));
for (const [k, v] of Object.entries(MAP)) {
  const [status, rest] = v.split(/:(.*)/s);
  if (status !== 'covered' && status !== 'partial') continue;
  for (const id of rest.split(' '))
    if (!ourIds.has(id))
      throw new Error(`MAP[${k}] names ${id}, which is not one of our rules`);
}

function classify(r: Rule): Row {
  const name = r.id.split('/')[1];
  const mapped = MAP[r.id];
  if (mapped) {
    const [status, ...rest] = mapped.split(':');
    return { ...r, status: status as Status, ours: rest.join(':') };
  }
  if (ours.has(name))
    return { ...r, status: 'covered', ours: ours.get(name)!.join(' ') };
  for (const [re, why] of FRAMEWORK_PATTERNS)
    if (re.test(r.id)) return { ...r, status: 'framework', ours: why };
  if (r.tc) return { ...r, status: 'types', ours: 'requiresTypeChecking' };
  return { ...r, status: 'missing', ours: '' };
}

// The list is only as current as the installed plugins: an outdated install drops
// the newer rules from the count without a word, so require the locked version.
const locked = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'),
).packages;
const versionOf = (plugin: string): string => {
  const dir = `node_modules/${plugin}`;
  const { version } = JSON.parse(
    fs.readFileSync(path.join(ROOT, dir, 'package.json'), 'utf8'),
  );
  if (version !== locked[dir].version)
    throw new Error(
      `${plugin} ${version} is installed but package-lock.json has ${locked[dir].version}: run npm ci, then re-run this script`,
    );
  return version;
};
const sets: [string, Row[]][] = [
  [
    `eslint-plugin-unicorn ${versionOf('eslint-plugin-unicorn')}`,
    (await load('eslint-plugin-unicorn', 'unicorn')).map(classify),
  ],
  [
    `eslint-plugin-sonarjs ${versionOf('eslint-plugin-sonarjs')}`,
    (await load('eslint-plugin-sonarjs', 'sonarjs')).map(classify),
  ],
  [
    `eslint-plugin-promise ${versionOf('eslint-plugin-promise')}`,
    (await load('eslint-plugin-promise', 'promise')).map(classify),
  ],
];

const BASELINE = path.join(
  ROOT,
  'docs/intents/quality-rule-gap/parity-baseline.json',
);
// Every bucket is in scope: style, framework, types and core rules are ours to
// build too; a skip is listed per rule with its reason, not by bucket.
const IN_SCOPE = new Set<Status>([
  'covered',
  'partial',
  'missing',
  'core',
  'style',
  'types',
  'framework',
]);
type Baseline = {
  pins: Record<string, [string, string]>;
  rules: Record<string, import('./quality-parity.mts').Parity>;
};
const readBaseline = (): Baseline | undefined =>
  fs.existsSync(BASELINE)
    ? JSON.parse(fs.readFileSync(BASELINE, 'utf8'))
    : undefined;

// --parity: run the competitors' own tests against ours and rewrite the
// baseline. --parity --check: fail if any rule passes fewer cases than the
// baseline records (a regression), without rewriting it.
if (process.argv.includes('--parity')) {
  const { measureParity } = await import('./quality-parity.mts');
  const rows = sets
    .flatMap(([, r]) => r)
    .filter((r) => IN_SCOPE.has(r.status))
    .map((r) => ({
      id: r.id,
      ours: r.status === 'covered' || r.status === 'partial' ? r.ours : '',
    }));
  const rules = await measureParity(rows);
  const { PINS: pins } = await import('./quality-parity.mts');
  if (process.argv.includes('--check')) {
    const old = readBaseline();
    if (!old) throw new Error(`${BASELINE} missing: run with --parity first`);
    const drops = Object.entries(old.rules)
      .filter(([id, o]) => (rules[id]?.passed ?? 0) < o.passed)
      .map(([id, o]) => `${id}: ${rules[id]?.passed ?? 0} < ${o.passed}`);
    if (drops.length) {
      console.error(
        `Own-test parity dropped below the baseline:\n  ${drops.join('\n  ')}\n` +
          'Fix the rule, or if the drop is intended, re-run `npx tsx scripts/quality-rule-gap.mts --parity` and commit the baseline.',
      );
      process.exit(1);
    }
    console.log('Own-test parity: no rule below baseline.');
    process.exit(0);
  }
  fs.writeFileSync(BASELINE, JSON.stringify({ pins, rules }, null, 2) + '\n');
}
const parity = readBaseline()?.rules ?? {};

const STATUSES: Status[] = [
  'covered',
  'partial',
  'missing',
  'core',
  'style',
  'types',
  'framework',
  'skipped',
];
const pct = (n: number, d: number) => `${((100 * n) / d).toFixed(1)}%`;
const summary: string[] = [
  '| Plugin | Rules | covered | partial | missing | core | style | types | framework | skipped | covered / all | covered / in scope | own tests passed, in scope |',
  '| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |',
];
for (const [label, rows] of sets) {
  const c = Object.fromEntries(
    STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]),
  ) as Record<Status, number>;
  const inScope = rows.length;
  const own = rows
    .map((r) => parity[r.id])
    .filter(Boolean)
    .reduce((a, p) => [a[0] + p.passed, a[1] + p.total], [0, 0]);
  summary.push(
    `| ${label} | ${rows.length} | ${STATUSES.map((s) => c[s]).join(' | ')} | ${pct(c.covered, rows.length)} | ${pct(c.covered, inScope)} | ${own[1] ? `${own[0]}/${own[1]} (${pct(own[0], own[1])})` : 'not measured'} |`,
  );
}

if (process.argv.includes('--summary')) {
  console.log(summary.join('\n'));
} else {
  const body = [
    '# Quality rule gap — unicorn, sonarjs and promise mapped to ours',
    '',
    `Generated by \`npx tsx scripts/quality-rule-gap.mts\` from the installed competitor plugins and \`apps/docs/src/data/rules-manifest.json\`. Do not edit by hand: change \`MAP\` in the script and re-run. Deprecated competitor rules are left out. Every bucket is in scope: covered, partial, missing, core, style, types and framework; only deprecated rules are left out. The ranked list of what to build is in [intent.md](./intent.md).`,
    '',
    ...summary,
    '',
    ...sets.flatMap(([label, rows]) => [
      `## ${label}`,
      '',
      '| Rule | Status | Ours / reason | Own tests passed | Recommended | Description |',
      '| --- | --- | --- | --: | --- | --- |',
      ...rows
        .sort(
          (a, b) =>
            STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) ||
            a.id.localeCompare(b.id),
        )
        .map(
          (r) =>
            `| \`${r.id}\` | ${r.status} | ${r.ours} | ${parity[r.id] ? `${parity[r.id].passed}/${parity[r.id].total}` : ''} | ${r.rec ? 'yes' : ''} | ${r.desc.replace(/</g, '&lt;').replace(/\|/g, '\\|')} |`,
        ),
      '',
    ]),
  ].join('\n');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, body);
  console.log(summary.join('\n'));
}
