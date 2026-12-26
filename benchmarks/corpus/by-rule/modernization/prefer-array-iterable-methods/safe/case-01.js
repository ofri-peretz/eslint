// modernization/prefer-array-iterable-methods — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-iterable-methods
const xs = [1, 2];
for (const v of xs) log(v);
