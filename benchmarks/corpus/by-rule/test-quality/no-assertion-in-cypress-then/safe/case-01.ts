// test-quality/no-assertion-in-cypress-then — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-assertion-in-cypress-then
cy.get('a').should(($a) => { expect($a.text()).to.equal('x'); });
