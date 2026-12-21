// modernization/prefer-type-guard — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// @caution      Derived from this rule's OWN RuleTester cases, so it cannot
//               measure this rule's precision — it passes by construction.
//               Its value is cross-rule: no OTHER rule may fire on it.
// This MUST NOT be flagged by modernization/prefer-type-guard
function isStr(x: unknown): x is string {
  return typeof x === 'string';
}
