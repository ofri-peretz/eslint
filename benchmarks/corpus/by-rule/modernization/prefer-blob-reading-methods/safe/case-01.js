// modernization/prefer-blob-reading-methods — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-blob-reading-methods
const text = await blob.text();
