// modernization/prefer-array-find — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-find
const item = items.find((x) => x.ok);
