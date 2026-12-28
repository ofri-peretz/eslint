// modernization/prefer-direct-iteration — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-direct-iteration
for (const item of new Set(a)) use(item);
