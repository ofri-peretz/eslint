---
title: no-node-modules-path-import
description: Disallow importing from a path inside node_modules instead of the package name.
tags: ['reliability', 'imports']
category: quality
autofix: false
---

> **Keywords:** no-node-modules-path-import, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A specifier such as `'../node_modules/lodash/fp'` or `'/app/node_modules/pkg/lib/x.js'` reaches into the installed tree by its location, so it breaks when the package manager hoists, dedupes, or uses a different layout (pnpm, Yarn PnP, a workspace). Import the package by name and let Node's resolution find it. The rule reports a static specifier that has a whole `node_modules` path segment in `import`, `export ... from`, dynamic `import()`, `import x = require()`, `require()` and `require.resolve()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                          |
| **Auto-Fix** | No                                                                                            |
| **Category** | Reliability                                                                                   |
| **Same as**  | [`sonarjs/no-internal-api-use`](https://sonarsource.github.io/rspec/#/rspec/S6627/javascript) |

## Examples

### ❌ Incorrect

```js
import fp from '../node_modules/lodash/fp';
const x = require('./node_modules/pkg/lib/x.js');
```

### ✅ Correct

```js
import fp from 'lodash/fp';
const x = require('pkg/lib/x.js');
```

## What is not reported

- A specifier that only contains the text (`'my_node_modules_dir'`, `'node_modules-backup'`): only a whole path segment counts.
- Template literals with an interpolation and any computed specifier.
- A `require` that the file declares itself, and `path.resolve('node_modules', ...)`, which is not an import.

## Options

This rule has no options.

## When Not To Use It

Turn it off in tooling that must read files out of the installed tree on purpose (a bundler plugin, a patch script). Load those with `fs` and a resolved path. The rule is on as an error in the recommended preset.

## Known False Negatives

- A path built at runtime (`require(base + '/node_modules/x')`) is not tracked.
- The rule cannot tell that a package name is itself an internal, unsupported entry point of the library; it only reports paths into `node_modules`.
