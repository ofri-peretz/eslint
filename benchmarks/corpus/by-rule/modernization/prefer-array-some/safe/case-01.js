// modernization/prefer-array-some — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-some
const ok = items.some((i) => i.ok);
