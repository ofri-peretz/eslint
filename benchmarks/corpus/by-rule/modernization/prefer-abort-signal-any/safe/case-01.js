// modernization/prefer-abort-signal-any — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-abort-signal-any
use(AbortSignal.any([a, b]));
