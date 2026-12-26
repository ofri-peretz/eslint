const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  PlusZero: 'let t = 0; t += 0;',
  TimesOne: 'let t = 1; t *= 1;',
  RealStep: 'let t = 0; t += step;',
  PlusOne: 'let t = 0; t += 1;',
  StringValue: "let t = ''; t += 0;",
  Parameter: 'function f(t) { t += 0; }',
};

module.exports = {
  rule: 'no-useless-compound-assignment',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
