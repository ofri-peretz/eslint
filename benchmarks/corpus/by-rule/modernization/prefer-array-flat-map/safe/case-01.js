// modernization/prefer-array-flat-map — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-flat-map
const out = items.flatMap((x) => [x, x]);
