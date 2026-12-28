// modernization/prefer-default-parameters — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-default-parameters
function f(a = 1) {
  return a;
}
