// modernization/prefer-await — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-await
async function load() {
  return await fetch(url);
}
