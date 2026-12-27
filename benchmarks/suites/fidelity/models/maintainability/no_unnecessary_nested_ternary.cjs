const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  SharedElse: 'x = a ? (b ? y : z) : z;',
  SharedThen: 'x = a ? y : b ? y : z;',
  SubscriptRead: "x = a ? (b ? y : o['k']) : o.k;",
  ThreeValues: 'x = a ? (b ? y : z) : w;',
  InCondition: 'x = (a ? b : c) ? y : z;',
  DifferentQuotes: 'x = a ? (b ? z : \'y\') : "y";',
};

module.exports = {
  rule: 'no-unnecessary-nested-ternary',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
