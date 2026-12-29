// test-quality/no-assertion-in-cypress-then — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-assertion-in-cypress-then
cy.get('a').then(($a) => { expect($a.text()).to.equal('x'); });
