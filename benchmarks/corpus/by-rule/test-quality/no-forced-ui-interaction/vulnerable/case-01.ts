// test-quality/no-forced-ui-interaction — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-forced-ui-interaction
cy.get('a').click({ force: true });
