# no-full-package-import

💼 This rule is enabled in the following configs: `recommended`, `typescript`.

<!-- end auto-generated rule header -->

Disallow full package imports from known large packages that prevent tree-shaking

## Rule Details

Binding a whole large package defeats tree-shaking. For each package in `blockedPackages` (by exact name), the rule reports a binding of the whole package object: a default import, a namespace import, `const x = require('pkg')` and `import x = require('pkg')`. Each entry carries a `suggestion` (and optional `example`) for the message. When `blockedPackages` is not set, a built-in list is used (lodash, lodash-es, rxjs, ramda, moment, underscore, rambda, validator, Font Awesome icon packs, aws-sdk and others).

An entry's `imports` list narrows what is reported: `default`, and/or `namespace` (which includes `require()`). The built-in `rambda` and `validator` entries report the default import only. Unlike `sonarjs/no-default-utility-imports`, no `package.json` version is consulted: the import costs the same whatever the declared range.

Not reported: named imports, a destructured `require`, type-only imports (erased, they bundle nothing), side-effect imports, re-exports, and subpaths (`lodash/debounce`, the recommended form).

### ❌ Incorrect

```ts
import _ from 'lodash';
import * as R from 'ramda';
const moment = require('moment');
import validator from 'validator';
```

### ✅ Correct

```ts
import debounce from 'lodash/debounce';
import { map } from 'rxjs';
import type Big from 'lodash';
```

## Options

```json
[
  {
    "type": "object",
    "properties": {
      "blockedPackages": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "name": {
              "type": "string"
            },
            "suggestion": {
              "type": "string"
            },
            "example": {
              "type": "string"
            },
            "imports": {
              "type": "array",
              "items": { "type": "string", "enum": ["default", "namespace"] }
            }
          },
          "required": ["name", "suggestion"]
        },
        "default": [],
        "description": "Packages to block full imports from"
      }
    },
    "additionalProperties": false
  }
]
```

## Implementation

- [Source Code](https://github.com/import-js/eslint-plugin-import-next/blob/main/src/rules/no-full-package-import.ts)
- [Test Cases](https://github.com/import-js/eslint-plugin-import-next/blob/main/src/tests/no-full-package-import.test.ts)

## OWASP Foundation

- **Category**: A00:2021 - General Security
