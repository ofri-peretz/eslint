const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  FindIndexEq: 'const x = a.findIndex((e) => e === v);',
  FindIndexEqLeft: 'const x = a.findIndex((e) => v === e);',
  FindLastIndexEq: 'const x = a.findLastIndex((e) => e === v);',
  LooseEq: 'const x = a.findIndex((e) => e == v);',
  Property: 'const x = a.findIndex((e) => e.id === v);',
  UndefinedValue: 'const x = a.findIndex((e) => e === undefined);',
  IndexOf: 'const x = a.indexOf(v);',
  SelfCompare: 'const x = a.findIndex((e) => e === e.p);',
};

module.exports = {
  rule: 'prefer-array-index-of',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
