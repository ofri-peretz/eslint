// modernization/prefer-aggregate-error — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-aggregate-error
const errors = [];
if (errors.length > 0) { throw new Error("x"); }
