// test-quality/no-fixed-wait — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-fixed-wait
cy.wait(5000);
