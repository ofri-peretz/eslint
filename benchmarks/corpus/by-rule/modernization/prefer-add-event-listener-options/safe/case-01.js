// modernization/prefer-add-event-listener-options — true negative
// @origin       rule-tests
// @generated    scripts/generate-corpus-fixtures.ts
// This MUST NOT be flagged by modernization/prefer-add-event-listener-options
el.addEventListener("click", f, { capture: true });
