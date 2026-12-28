# prefer-module

💡 This rule is manually fixable by editor suggestions.

<!-- end auto-generated rule header -->

Disallow CommonJS-only syntax and globals in files that should be ES modules

## Rule Details

Reports what stops a file from running as an ES module: a `"use strict"` directive, a `return` outside a function, and the CommonJS globals `require`, `module`, `exports`, `__filename` and `__dirname`. A name the file binds itself (for example `const require = createRequire(import.meta.url)`) is not the global. `.cjs` and `.cts` files are skipped.

It differs from [`no-commonjs`](./no-commonjs.md), which follows `eslint-plugin-import`: that rule looks only at `require()` calls and `exports` assignments, and has options to allow some of them.

The globals are found only when the config declares them (`globals.node`, or `sourceType: 'commonjs'`).

## Examples

### ❌ Incorrect

```js
'use strict';
const fs = require('fs');
module.exports = path.join(__dirname, 'a');
```

### ✅ Correct

```js
import fs from 'node:fs';
export default path.join(import.meta.dirname, 'a');
```

## Options

This rule has no options.

## When Not To Use It

Projects that ship CommonJS, or that must run on a Node.js version without `import.meta.dirname`.

## Known False Negatives

- A CommonJS global the config does not declare.
- There is no autofix for `require` and `exports`: rewriting them to `import`/`export` can change load order and behaviour.
