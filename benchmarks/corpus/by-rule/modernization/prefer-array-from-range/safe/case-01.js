// modernization/prefer-array-from-range — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-from-range
const range = Array.from({ length: 5 }, (_, index) => index);
