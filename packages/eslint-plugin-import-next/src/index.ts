/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * eslint-plugin-import-next
 *
 * A drop-in replacement for eslint-plugin-import: graded by that plugin's own
 * test suite it passes 2,035 of 2,135 cases (95.3%, eslint-plugin-import@2.32.0,
 * benchmarks/results/ilb-import-parity/2026-11-19.json).
 * Covers import validation, module resolution, circular dependencies,
 * and export style enforcement.
 *
 * Compatible with ESLint 8+ and ESLint 9+
 *
 * @see https://eslint.org/docs/latest/extend/plugins - ESLint Plugin Documentation
 */

import type { TSESLint } from '@interlace/eslint-devkit';
import { withCanonicalDocsUrls } from '@interlace/eslint-devkit';
// This module, as its importers see it: `module.exports` once compiled to
// CommonJS, the module namespace under vitest. `flatConfigs` and the default
// export use it so that every way of loading the package yields one plugin
// object. See `flatConfigs` below.
// eslint-disable-next-line import-next/no-self-import -- deliberate: the plugin is this module
import * as self from './index';

// Module Resolution Rules
import { noDuplicates } from './rules/no-duplicates';
import { named } from './rules/named';
import { defaultRule } from './rules/default';
import { namespace } from './rules/namespace';
import { extensions } from './rules/extensions';
import { noSelfImport } from './rules/no-self-import';
import { noUnresolved } from './rules/no-unresolved';
import { noAbsolutePath } from './rules/no-absolute-path';
import { noDynamicRequire } from './rules/no-dynamic-require';
import { noRelativePackages } from './rules/no-relative-packages';
import { noUselessPathSegments } from './rules/no-useless-path-segments';

// Module System Rules
import { noAmd } from './rules/no-amd';
import { noCommonjs } from './rules/no-commonjs';
import { preferModule } from './rules/prefer-module';
import { importStyle } from './rules/import-style';
import { preferNativeLodashAlternative } from './rules/prefer-native-lodash-alternative';
import { noNodejsModules } from './rules/no-nodejs-modules';
import { noImportModuleExports } from './rules/no-import-module-exports';
import { unambiguous } from './rules/unambiguous';

// Dependency Boundaries Rules
import { noCycle, clearCircularDependencyCache } from './rules/no-cycle';
import { noInternalModules } from './rules/no-internal-modules';
import { noCrossDomainImports } from './rules/no-cross-domain-imports';
import { enforceDependencyDirection } from './rules/enforce-dependency-direction';
import { noRestrictedPaths } from './rules/no-restricted-paths';
import { noRelativeParentImports } from './rules/no-relative-parent-imports';

// Export Style Rules
import { exportRule } from './rules/export';
import { noDefaultExport } from './rules/no-default-export';
import { noNamedExport } from './rules/no-named-export';
import { preferDefaultExport } from './rules/prefer-default-export';
import { noAnonymousDefaultExport } from './rules/no-anonymous-default-export';
import { noMutableExports } from './rules/no-mutable-exports';
import { noDeprecated } from './rules/no-deprecated';
import { exportsLast } from './rules/exports-last';
import { groupExports } from './rules/group-exports';

// Import Style Rules
import { enforceImportOrder } from './rules/enforce-import-order';
import { order } from './rules/order';
import { noUnassignedImport } from './rules/no-unassigned-import';
import { first } from './rules/first';
import { importsFirst } from './rules/imports-first';
import { newlineAfterImport } from './rules/newline-after-import';
import { noEmptyNamedBlocks } from './rules/no-empty-named-blocks';
import { noNamedAsDefault } from './rules/no-named-as-default';
import { noNamedAsDefaultMember } from './rules/no-named-as-default-member';
import { noNamedDefault } from './rules/no-named-default';
import { noNamespace } from './rules/no-namespace';
import { consistentTypeSpecifierStyle } from './rules/consistent-type-specifier-style';
import { dynamicImportChunkname } from './rules/dynamic-import-chunkname';

// Dependency Management Rules
import { noExtraneousDependencies } from './rules/no-extraneous-dependencies';
import { noUnusedModules } from './rules/no-unused-modules';
import { maxDependencies } from './rules/max-dependencies';
import { preferNodeProtocol } from './rules/prefer-node-protocol';
import { enforceNodeProtocolUsage } from './rules/enforce-node-protocol-usage';
import { noWebpackLoaderSyntax } from './rules/no-webpack-loader-syntax';

// Bundle Optimization Rules (Phase 2)
import { noBarrelFile } from './rules/no-barrel-file';
import { noBarrelImport } from './rules/no-barrel-import';
import { preferTreeShakeableImports } from './rules/prefer-tree-shakeable-imports';
import { preferDirectImport } from './rules/prefer-direct-import';
import { noFullPackageImport } from './rules/no-full-package-import';

// Enterprise Governance Rules (Phase 4)
import { enforceTeamBoundaries } from './rules/enforce-team-boundaries';
import { noLegacyImports } from './rules/no-legacy-imports';
import { requireImportApproval } from './rules/require-import-approval';
import { preferModernApi } from './rules/prefer-modern-api';

/**
 * Collection of all ESLint rules provided by this plugin
 * Full backwards compatibility with eslint-plugin-import
 */
export const rules = {
  // Module Resolution Rules
  'no-duplicates': noDuplicates,
  named: named,
  default: defaultRule,
  namespace: namespace,
  extensions: extensions,
  'no-self-import': noSelfImport,
  'no-unresolved': noUnresolved,
  'no-absolute-path': noAbsolutePath,
  'no-dynamic-require': noDynamicRequire,
  'no-relative-packages': noRelativePackages,
  'no-useless-path-segments': noUselessPathSegments,
  'no-webpack-loader-syntax': noWebpackLoaderSyntax,

  // Module System Rules
  'no-amd': noAmd,
  'no-commonjs': noCommonjs,
  'prefer-module': preferModule,
  'import-style': importStyle,
  'prefer-native-lodash-alternative': preferNativeLodashAlternative,
  'no-nodejs-modules': noNodejsModules,
  'no-import-module-exports': noImportModuleExports,
  unambiguous: unambiguous,

  // Dependency Boundaries Rules
  'no-cycle': noCycle,
  'no-internal-modules': noInternalModules,
  'no-cross-domain-imports': noCrossDomainImports,
  'enforce-dependency-direction': enforceDependencyDirection,
  'no-restricted-paths': noRestrictedPaths,
  'no-relative-parent-imports': noRelativeParentImports,

  // Export Style Rules
  export: exportRule,
  'no-default-export': noDefaultExport,
  'no-named-export': noNamedExport,
  'prefer-default-export': preferDefaultExport,
  'no-anonymous-default-export': noAnonymousDefaultExport,
  'no-mutable-exports': noMutableExports,
  'no-deprecated': noDeprecated,
  'exports-last': exportsLast,
  'group-exports': groupExports,

  // Import Style Rules
  'enforce-import-order': enforceImportOrder,
  // eslint-plugin-import's `import/order`, its options and its defaults.
  // import-next's opinionated ordering is `enforce-import-order`.
  order: order,
  'no-unassigned-import': noUnassignedImport,
  first: first,
  // eslint-plugin-import's deprecated alias of `first`; same behaviour, same options.
  'imports-first': importsFirst,
  'newline-after-import': newlineAfterImport,
  'no-empty-named-blocks': noEmptyNamedBlocks,
  'no-named-as-default': noNamedAsDefault,
  'no-named-as-default-member': noNamedAsDefaultMember,
  'no-named-default': noNamedDefault,
  'no-namespace': noNamespace,
  'consistent-type-specifier-style': consistentTypeSpecifierStyle,
  'dynamic-import-chunkname': dynamicImportChunkname,

  // Dependency Management Rules
  'no-extraneous-dependencies': noExtraneousDependencies,
  'no-unused-modules': noUnusedModules,
  'max-dependencies': maxDependencies,
  'prefer-node-protocol': preferNodeProtocol,
  'enforce-node-protocol-usage': enforceNodeProtocolUsage,

  // Bundle Optimization Rules (Phase 2)
  'no-barrel-file': noBarrelFile,
  'no-barrel-import': noBarrelImport,
  'prefer-tree-shakeable-imports': preferTreeShakeableImports,
  'prefer-direct-import': preferDirectImport,
  'no-full-package-import': noFullPackageImport,

  // Enterprise Governance Rules (Phase 4)
  'enforce-team-boundaries': enforceTeamBoundaries,
  'no-legacy-imports': noLegacyImports,
  'require-import-approval': requireImportApproval,
  'prefer-modern-api': preferModernApi,
} satisfies Record<string, TSESLint.RuleModule<string, readonly unknown[]>>;

/**
 * Stamp canonical documentation URLs onto every rule above.
 *
 * Applied as a statement rather than by wrapping the object literal: the docs
 * stats generator locates the rule map with `export const rules ... = {`, and a
 * wrapping call makes that regex miss and silently report zero rules. The helper
 * mutates in place and returns the same object, so this is equivalent.
 */
withCanonicalDocsUrls('plugin-import-next', rules);

const base = {
  meta: {
    name: 'eslint-plugin-import-next',
    version: '4.2.7',
  },
  rules,
} satisfies TSESLint.FlatConfig.Plugin;

/**
 * `meta` at the top level of the module, as eslint-plugin-import has it, so the
 * module object itself is a complete plugin: `{ meta, rules }`.
 */
export const meta = base.meta;

/**
 * The ESLint plugin object: this module itself (`self`), not a separate inner
 * object. Node hands an `eslint.config.mjs` default import the whole
 * `module.exports`, while TypeScript/jiti/bundler interop read
 * `exports.default`; making `plugin`, the default export, and every preset's
 * `plugins` entry the SAME object means a consumer can register the plugin
 * themselves next to any preset (`configs.*` under `import-next`,
 * `flatConfigs.*` under `import`) without ESLint's "Cannot redefine plugin"
 * error, whichever loader read the package.
 */
export const plugin = self as unknown as typeof base;

/**
 * Preset configurations for common use cases
 */
export const configs = {
  /**
   * Flagship preset — exactly the rule from this plugin that appears in the
   * ecosystem-wide flagship list (`.agent/flagship-rules.md`). Use this when
   * you want the highest-signal subset shippable in CI gates without the
   * noise of `recommended`.
   */
  flagship: {
    plugins: { 'import-next': plugin },
    rules: {
      'import-next/no-cycle': 'error',
    },
  },

  /**
   * Recommended configuration for most projects
   *
   * Includes essential rules with sensible defaults:
   * - Errors on unresolved imports
   * - Errors on circular dependencies
   * - Warns on module system violations
   * - Warns on import order issues
   */
  recommended: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      // Module Resolution - Critical
      'import-next/no-unresolved': 'error',
      'import-next/named': 'error',
      'import-next/default': 'error',
      'import-next/namespace': 'warn',
      'import-next/no-duplicates': 'error',
      'import-next/export': 'error',

      // Dependency Boundaries - Critical
      'import-next/no-cycle': 'error',
      'import-next/no-self-import': 'error',

      // Helpful Warnings
      'import-next/no-named-as-default': 'warn',
      'import-next/no-named-as-default-member': 'warn',

      // Module System - Recommended
      'import-next/no-amd': 'warn',

      // Import Style - Recommended
      //
      // `order`, `first` and `newline-after-import` are NOT here, and their
      // absence is the point. They are pure formatting, they are fully
      // auto-fixable, and on the pinned 8-repository corpus they produced 5,071
      // of this plugin's findings — `order` 3,597, `newline-after-import` 835,
      // `first` 639. A consumer who installs a security-positioned ecosystem
      // and is met by four thousand import-ordering warnings does not read them
      // and does not keep the plugin; the README's own FP/FN section makes the
      // argument, and an ignored tool has zero recall regardless of what it
      // detects.
      //
      // This also restores parity with upstream. `eslint-plugin-import`'s
      // `recommended` is eight rules and excludes all three deliberately, and
      // ESLint core deprecated its own formatting rules in 8.53 on the same
      // reasoning: formatting belongs to a formatter.
      //
      // They are not removed from the plugin. `import-style` already carries
      // all three, and `strict` carries them too, so opting back in is one
      // config line.
      'import-next/no-empty-named-blocks': 'warn',

      // Dependency Management
      'import-next/no-extraneous-dependencies': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Strict configuration for maximum enforcement
   *
   * All rules set to error for production-ready code
   */
  strict: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      // Module Resolution
      'import-next/no-unresolved': 'error',
      'import-next/named': 'error',
      'import-next/default': 'error',
      'import-next/namespace': 'error',
      'import-next/extensions': 'error',
      'import-next/no-self-import': 'error',
      'import-next/no-duplicates': 'error',
      'import-next/no-absolute-path': 'error',
      'import-next/no-dynamic-require': 'error',
      'import-next/no-useless-path-segments': 'error',
      'import-next/export': 'error',

      // Module System
      'import-next/no-amd': 'error',
      'import-next/no-commonjs': 'error',
      'import-next/no-nodejs-modules': 'error',
      'import-next/no-import-module-exports': 'error',
      'import-next/unambiguous': 'error',

      // Dependency Boundaries
      'import-next/no-cycle': 'error',
      'import-next/no-internal-modules': 'error',
      'import-next/no-cross-domain-imports': 'error',
      'import-next/enforce-dependency-direction': 'error',
      'import-next/no-restricted-paths': 'error',
      'import-next/no-relative-parent-imports': 'error',
      'import-next/no-relative-packages': 'error',

      // Export Style
      'import-next/no-anonymous-default-export': 'error',
      'import-next/no-mutable-exports': 'error',
      'import-next/no-deprecated': 'error',
      'import-next/exports-last': 'error',
      'import-next/group-exports': 'error',

      // Import Style
      'import-next/enforce-import-order': 'error',
      'import-next/no-unassigned-import': 'error',
      'import-next/first': 'error',
      'import-next/newline-after-import': 'error',
      'import-next/no-empty-named-blocks': 'error',
      'import-next/no-named-as-default': 'error',
      'import-next/no-named-as-default-member': 'error',
      'import-next/no-named-default': 'error',
      'import-next/no-namespace': 'error',
      // `prefer-top-level`, NOT the rule's `prefer-inline` default, because
      // this config also runs `no-cycle` at `error`. `prefer-inline` autofixes
      // `import type { Foo } from './y'` into `import { type Foo } from './y'`
      // — and `no-cycle` reports the first spelling while treating the second
      // as erased. Pairing them meant `--fix` could rewrite a detected runtime
      // cycle into one the cycle gate no longer sees. Locked by
      // `no-cycle-config-pairing.test.ts`.
      'import-next/consistent-type-specifier-style': [
        'error',
        'prefer-top-level',
      ],

      // Dependency Management
      'import-next/no-extraneous-dependencies': 'error',
      'import-next/no-unused-modules': 'error',
      'import-next/max-dependencies': 'error',
      'import-next/prefer-node-protocol': 'error',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * TypeScript configuration
   *
   * Optimized for TypeScript projects
   */
  typescript: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      'import-next/no-unresolved': 'error',
      'import-next/named': 'off', // TypeScript handles this
      'import-next/default': 'error',
      'import-next/namespace': 'error',
      'import-next/export': 'error',
      'import-next/no-cycle': 'error',
      'import-next/no-duplicates': 'error',
      'import-next/enforce-import-order': 'warn',
      'import-next/first': 'warn',
      'import-next/newline-after-import': 'warn',
      // `prefer-top-level` for the same reason as in `strict` above: this
      // config runs `no-cycle` at `error`, and `prefer-inline`'s autofix turns
      // the spelling `no-cycle` catches into the one it silences.
      'import-next/consistent-type-specifier-style': [
        'warn',
        'prefer-top-level',
      ],
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Module resolution focused configuration
   *
   * Ensures all imports resolve correctly
   */
  'module-resolution': {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      'import-next/no-unresolved': 'error',
      'import-next/named': 'error',
      'import-next/default': 'error',
      'import-next/namespace': 'error',
      'import-next/extensions': 'warn',
      'import-next/no-self-import': 'error',
      'import-next/no-duplicates': 'error',
      'import-next/no-absolute-path': 'error',
      'import-next/no-useless-path-segments': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Import style focused configuration
   *
   * Enforces consistent import formatting
   */
  'import-style': {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      'import-next/enforce-import-order': 'error',
      'import-next/first': 'error',
      'import-next/newline-after-import': 'error',
      'import-next/no-duplicates': 'error',
      'import-next/no-unassigned-import': 'warn',
      'import-next/no-empty-named-blocks': 'error',
      'import-next/no-namespace': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * ESM-only configuration
   *
   * Enforces ES Modules and prohibits CommonJS/AMD
   */
  esm: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      'import-next/no-amd': 'error',
      'import-next/no-commonjs': 'error',
      'import-next/no-import-module-exports': 'error',
      'import-next/unambiguous': 'error',
      'import-next/prefer-node-protocol': 'error',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Architecture boundaries configuration
   *
   * Enforces clean architecture and module boundaries
   */
  architecture: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      'import-next/no-cycle': 'error',
      'import-next/no-internal-modules': 'error',
      'import-next/no-cross-domain-imports': 'error',
      'import-next/enforce-dependency-direction': 'error',
      'import-next/no-restricted-paths': 'error',
      'import-next/no-relative-parent-imports': 'warn',
      'import-next/no-relative-packages': 'error',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Errors-only configuration (matches eslint-plugin-import)
   */
  errors: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      'import-next/no-unresolved': 'error',
      'import-next/named': 'error',
      'import-next/default': 'error',
      'import-next/namespace': 'error',
      'import-next/export': 'error',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Warnings-only configuration (matches eslint-plugin-import)
   */
  warnings: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      'import-next/no-named-as-default': 'warn',
      'import-next/no-named-as-default-member': 'warn',
      'import-next/no-duplicates': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Performance optimization configuration (Phase 2)
   *
   * Detects import patterns that harm build performance and tree-shaking:
   * - Barrel files that bloat bundles
   * - Imports from barrel files
   * - Non-tree-shakeable import patterns (namespace imports)
   *
   * Real-world impact:
   * - Atlassian reduced Jira build times by 75%
   * - Bundle size reductions of 50-85%
   *
   * @see https://marvinh.dev/blog/speeding-up-javascript-ecosystem-part-7/
   */
  performance: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      // Bundle Optimization - Critical
      'import-next/no-barrel-file': 'error',
      'import-next/no-barrel-import': 'warn',
      'import-next/prefer-tree-shakeable-imports': 'warn',
      'import-next/prefer-direct-import': 'warn',
      'import-next/no-full-package-import': 'warn',

      // Dependency Boundaries - Impact on build graph
      'import-next/no-cycle': 'error',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Enterprise governance configuration (Phase 4)
   *
   * Rules designed for large organizations (1000+ developers):
   * - Team boundaries to prevent unauthorized cross-team imports
   * - Legacy import detection for migration tracking
   *
   * Note: These rules require configuration. See documentation for examples.
   *
   * @example
   * // eslint.config.js
   * {
   *   plugins: { 'import-next': importNext },
   *   rules: {
   *     'import-next/enforce-team-boundaries': ['error', {
   *       teams: [
   *         { team: 'platform', paths: ['src/platform/**'], allowedDependencies: ['shared'] },
   *         { team: 'payments', paths: ['src/payments/**'], allowedDependencies: ['platform', 'shared'] },
   *       ],
   *     }],
   *     'import-next/no-legacy-imports': ['warn', {
   *       mappings: [
   *         { deprecated: 'moment', replacement: 'date-fns', reason: 'moment is in maintenance mode' },
   *       ],
   *     }],
   *   },
   * }
   */
  enterprise: {
    plugins: {
      'import-next': plugin,
    },
    rules: {
      // Team boundaries - requires configuration
      'import-next/enforce-team-boundaries': 'off', // Disabled by default - requires teams config

      // Legacy import tracking - requires configuration
      'import-next/no-legacy-imports': 'off', // Disabled by default - requires mappings config

      // Architecture boundaries
      'import-next/no-cross-domain-imports': 'warn',
      'import-next/enforce-dependency-direction': 'warn',
      'import-next/no-internal-modules': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,
};

/** The keys eslint-plugin-import@2.32.0 exposes on its `flatConfigs`. */
export type FlatConfigName =
  | 'recommended'
  | 'errors'
  | 'warnings'
  | 'react'
  | 'react-native'
  | 'electron'
  | 'typescript';

/*
 * eslint-plugin-import 2.32.0's `config/typescript.js`. `.d.ts` is left out on
 * purpose upstream: TypeScript already checks types resolve, and it would mask
 * an unresolved implementation file.
 */
const typeScriptExtensions = ['.ts', '.cts', '.mts', '.tsx'];
const allExtensions = [...typeScriptExtensions, '.js', '.jsx', '.mjs', '.cjs'];

/**
 * eslint-plugin-import's flat configs, key for key: the same rule IDs under
 * the `import/` namespace, the same severities (numeric where upstream writes
 * numbers), the same `settings` and `languageOptions`, and the same
 * `name: 'import/<key>'`, read from eslint-plugin-import@2.32.0's
 * `config/flat/*.js` and `lib/index.js`. A config written against
 * eslint-plugin-import keeps working when only its import line changes:
 *
 *   import importPlugin from 'eslint-plugin-import-next';
 *   export default [importPlugin.flatConfigs.recommended, importPlugin.flatConfigs.typescript];
 *
 * `plugins.import` is `plugin`, i.e. this module itself, the same object a
 * consumer's default import or `require()` returns, so registering it again,
 * `{ plugins: { import: importPlugin } }`, next to a flat config does not trip
 * ESLint's "Cannot redefine plugin" check. (eslint-plugin-import registers a
 * separate inner object, so that combination throws there.)
 *
 * Locked against upstream by `flat-configs.test.ts`.
 */
export const flatConfigs: Record<FlatConfigName, TSESLint.FlatConfig.Config> = {
  recommended: {
    name: 'import/recommended',
    plugins: { import: plugin },
    rules: {
      // analysis/correctness
      'import/no-unresolved': 'error',
      'import/named': 'error',
      'import/namespace': 'error',
      'import/default': 'error',
      'import/export': 'error',
      // red flags (thus, warnings)
      'import/no-named-as-default': 'warn',
      'import/no-named-as-default-member': 'warn',
      'import/no-duplicates': 'warn',
    },
    languageOptions: {
      ecmaVersion: 2018,
      sourceType: 'module',
    },
  },
  errors: {
    name: 'import/errors',
    plugins: { import: plugin },
    rules: {
      'import/no-unresolved': 2,
      'import/named': 2,
      'import/namespace': 2,
      'import/default': 2,
      'import/export': 2,
    },
  },
  warnings: {
    name: 'import/warnings',
    plugins: { import: plugin },
    rules: {
      'import/no-named-as-default': 1,
      'import/no-named-as-default-member': 1,
      'import/no-duplicates': 1,
    },
  },
  react: {
    name: 'import/react',
    plugins: { import: plugin },
    settings: {
      'import/extensions': ['.js', '.jsx', '.mjs', '.cjs'],
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
  },
  'react-native': {
    name: 'import/react-native',
    plugins: { import: plugin },
    settings: {
      'import/resolver': {
        node: {
          extensions: ['.js', '.web.js', '.ios.js', '.android.js'],
        },
      },
    },
  },
  electron: {
    name: 'import/electron',
    plugins: { import: plugin },
    settings: {
      'import/core-modules': ['electron'],
    },
  },
  typescript: {
    name: 'import/typescript',
    plugins: { import: plugin },
    settings: {
      'import/extensions': allExtensions,
      'import/external-module-folders': ['node_modules', 'node_modules/@types'],
      'import/parsers': {
        '@typescript-eslint/parser': typeScriptExtensions,
      },
      'import/resolver': {
        node: {
          extensions: allExtensions,
        },
      },
    },
    rules: {
      // TypeScript compilation already ensures that named imports exist in the referenced module
      'import/named': 'off',
    },
  },
};

// Re-export utility for clearing circular dependency cache
export { clearCircularDependencyCache };

/*
 * The default export is the module object itself, the same object as `plugin`
 * and as every preset's `plugins` entry (see `plugin` above). It carries
 * `meta` and `rules` as before, so anything that worked with the old default
 * still does.
 */
export interface ImportNextPlugin {
  meta: typeof meta;
  rules: typeof rules;
  plugin: typeof plugin;
  configs: typeof configs;
  flatConfigs: typeof flatConfigs;
  clearCircularDependencyCache: typeof clearCircularDependencyCache;
  default: ImportNextPlugin;
}
const importNext = self as unknown as ImportNextPlugin;
export default importNext;
