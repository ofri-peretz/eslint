// modernization/prefer-array-from-async — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-array-from-async
const out = await Array.fromAsync(stream);
