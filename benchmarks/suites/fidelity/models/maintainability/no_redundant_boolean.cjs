const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  StrictEquals: 'if (a === true) {}',
  LooseTrue: 'if (a == true) {}',
  NegatedLiteral: 'x = !true;',
  AndInIf: 'if (a && true) {}',
  OrInValue: 'x = a || false;',
};

module.exports = {
  rule: 'no-redundant-boolean',
  domain: 5,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
