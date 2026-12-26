// modernization/prefer-array-last-methods — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-last-methods
const last = items.findLast((i) => i.ok);
