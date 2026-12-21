// modernization/prefer-abort-signal-timeout — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-abort-signal-timeout
fetch(u, { signal: AbortSignal.timeout(5000) });
