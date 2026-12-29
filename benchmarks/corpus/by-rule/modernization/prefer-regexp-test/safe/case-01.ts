// modernization/prefer-regexp-test — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by modernization/prefer-regexp-test
if (/a/.test(s)) {}
