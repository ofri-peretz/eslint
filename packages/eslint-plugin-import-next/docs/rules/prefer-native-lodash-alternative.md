# prefer-native-lodash-alternative

<!-- end auto-generated rule header -->

Disallow lodash and underscore calls that have a native equivalent

## Rule Details

The callee is followed back to `lodash`, `lodash-es` or `underscore` (imports, `require`, per-method packages such as `lodash.uniq`, constant aliases). Methods that also accept objects (`map`, `filter`, `find`, `some`, …) are reported only when the collection is an array literal or string literal, or its type says so. A method newer than `languageOptions.ecmaVersion` is not reported.

## Examples

### ❌ Incorrect

```js
import _ from 'lodash';
_.keys(object);
_.map([1, 2], (n) => n * 2);
```

### ✅ Correct

```js
import _ from 'lodash';
Object.keys(object);
_.map(maybeObject, (n) => n * 2);
_.map(users, 'name');
```

## Options

This rule has no options.

## When Not To Use It

If you rely on lodash accepting `null` or `undefined`: `_.keys(null)` is `[]`, `Object.keys(null)` throws.

## Known False Negatives

- `lodash/fp`, chained wrappers (`_(a).map()`) and an unimported global `_`.
- A shape-dependent method on a value that is neither a literal nor typed as an array or string.
