// modernization/prefer-boolean-return — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-boolean-return
function ok(a) {
  return a > 1;
}
