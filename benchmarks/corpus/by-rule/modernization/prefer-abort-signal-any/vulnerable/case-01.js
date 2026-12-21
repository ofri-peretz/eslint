// modernization/prefer-abort-signal-any — true positive
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// @caution      Derived from this rule's OWN RuleTester cases, so it cannot
//               measure this rule's precision — it passes by construction.
//               Its value is cross-rule: no OTHER rule may fire on it.
// This MUST be flagged by modernization/prefer-abort-signal-any
const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); use(c.signal);
