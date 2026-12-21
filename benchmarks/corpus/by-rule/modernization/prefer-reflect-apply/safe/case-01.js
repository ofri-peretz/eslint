// modernization/prefer-reflect-apply — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-reflect-apply
Reflect.apply(fn, null, args);
