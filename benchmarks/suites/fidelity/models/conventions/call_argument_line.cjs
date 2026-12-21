const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Same: 'f(a);',
  Break: 'f\n(a);',
  ArgsBelow: 'f(\n  a,\n);',
  NewBreak: 'new F\n(a);',
  NewSame: 'new F(a);',
};

module.exports = {
  rule: 'call-argument-line',
  domain: 5,
  traces: 300,
  key: keyOf('call'),
  code: (s) =>
    `declare const a: number;\ndeclare function f(x?: number): void;\ndeclare class F { constructor(x?: number); }\n${CODE[tag(s.call)]}\n`,
};
