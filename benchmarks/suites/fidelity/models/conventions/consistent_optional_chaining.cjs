const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Redundant: 'a.b && a?.c;',
  Missing: 'a?.b || a.c;',
  Plain: 'a && a.b;',
  Safe: 'a?.b || a?.c;',
  Other: 'a && b?.c;',
};

module.exports = {
  rule: 'consistent-optional-chaining',
  domain: 5,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
