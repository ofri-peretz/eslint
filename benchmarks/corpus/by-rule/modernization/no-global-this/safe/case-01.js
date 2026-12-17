// modernization/no-global-this — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/no-global-this
globalThis.foo = 1;
