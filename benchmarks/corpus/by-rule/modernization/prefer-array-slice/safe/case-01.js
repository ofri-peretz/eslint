// modernization/prefer-array-slice — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-slice
const first = items.slice(1)[0];
