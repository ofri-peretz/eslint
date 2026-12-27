const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Before: 'f(a , b);',
  Glued: 'f(a,b);',
  Normal: 'f(a, b);',
  Trailing: 'f(a,);',
  Holes: 'x = [, a, , b];',
  Double: 'f(a,  b);',
};

module.exports = {
  rule: 'comma-spacing',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
