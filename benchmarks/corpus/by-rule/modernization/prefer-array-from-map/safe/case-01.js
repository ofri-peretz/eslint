// modernization/prefer-array-from-map — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-from-map
const doubled = Array.from(set, (x) => x * 2);
