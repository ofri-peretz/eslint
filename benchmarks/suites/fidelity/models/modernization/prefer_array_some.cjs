const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  FilterLenGtZero: 'const x = a.filter(f).length > 0;',
  FilterLenEqZero: 'const x = a.filter(f).length === 0;',
  FindIndexNotMinusOne: 'const x = a.findIndex(f) !== -1;',
  FindNotUndefined: 'const x = a.find(f) !== undefined;',
  FilterLenTruthy: 'if (a.filter(f).length) go();',
  FindTruthy: 'if (a.find(f)) go();',
  FilterLenGtTwo: 'const x = a.filter(f).length > 2;',
  FindIndexValue: 'const x = a.findIndex(f);',
  Some: 'const x = a.some(f);',
};

module.exports = {
  rule: 'prefer-array-some',
  domain: 9,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
