# import-style

<!-- end auto-generated rule header -->

Enforce the import style each module is meant to use

## Rule Details

Each configured module has the styles it may be imported in: `unassigned`, `default`, `namespace`, `named`. Out of the box `path` and `chalk` take a default import and `util` takes named imports; `node:` spellings are the same module. `require()`, `import()` and, on request, `export … from` are checked too.

## Examples

### ❌ Incorrect

```js
import { join } from 'node:path';
const util = require('util');
```

### ✅ Correct

```js
import path from 'node:path';
const { promisify } = require('util');
```

## Options

| Option                | Default | Meaning                                                                                       |
| --------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `styles`              | `{}`    | module → `{ unassigned, default, namespace, named }` booleans, or `false` to stop checking it |
| `extendDefaultStyles` | `true`  | merge `styles` over the built-in three                                                        |
| `checkImport`         | `true`  | check `import` declarations                                                                   |
| `checkDynamicImport`  | `true`  | check `import()`                                                                              |
| `checkExportFrom`     | `false` | check `export … from`                                                                         |
| `checkRequire`        | `true`  | check `require()`                                                                             |

Setting all four styles to `false` disallows every import of the module. With `require()`, allowing `default` also allows binding the whole value.

## When Not To Use It

If your team has no agreed import style per module.

## Known False Negatives

- A module name that is not a constant string.
- A style used through a later access (`path.default`).
