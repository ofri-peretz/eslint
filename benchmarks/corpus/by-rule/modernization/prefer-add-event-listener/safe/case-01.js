// modernization/prefer-add-event-listener — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-add-event-listener
button.addEventListener("click", () => go());
