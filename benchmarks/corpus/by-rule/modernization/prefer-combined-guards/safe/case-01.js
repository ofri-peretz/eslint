// modernization/prefer-combined-guards — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-combined-guards
function f() {
  if (!a || !b) return;
}
