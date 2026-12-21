// modernization/prefer-aggregate-error — true positive
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// @caution      Derived from this rule's OWN RuleTester cases, so it cannot
//               measure this rule's precision — it passes by construction.
//               Its value is cross-rule: no OTHER rule may fire on it.
// This MUST be flagged by modernization/prefer-aggregate-error
const errors: Error[] = [];
if (errors.length > 0) {
  throw new Error('x');
}
