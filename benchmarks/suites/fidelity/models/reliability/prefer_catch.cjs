const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SHAPE = {
  ThenZero: 'p.then()',
  ThenOne: 'p.then(a)',
  ThenTwo: 'p.then(a, b)',
  ThenNullFn: 'p.then(null, b)',
  ThenUndefinedFn: 'p.then(undefined, b)',
  ThenThree: 'p.then(a, b, c)',
  ThenSpread: 'p.then(a, ...rest)',
  CatchOne: 'p.catch(b)',
  FinallyTwo: 'p.finally(a, b)',
};

module.exports = {
  rule: 'prefer-catch',
  domain: 9,
  traces: 300,
  key: keyOf('shape'),
  code: (s) =>
    [
      'declare const p: any;',
      'declare const a: any, b: any, c: any;',
      'declare const rest: any[];',
      `${SHAPE[tag(s.shape)]};`,
      '',
    ].join('\n'),
};
