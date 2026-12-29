// test-quality/no-fixed-wait — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-fixed-wait
cy.wait('@users');
