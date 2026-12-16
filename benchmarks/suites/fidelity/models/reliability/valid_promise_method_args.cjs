const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const ARGS = {
  Zero: '',
  One: 'a',
  Two: 'a, b',
  Three: 'a, b, c',
  Spread: '...rest',
};
const CALLEE = {
  Then: 'p.then',
  Catch: 'p.catch',
  Finally: 'p.finally',
  Resolve: 'Promise.resolve',
  Reject: 'Promise.reject',
  All: 'Promise.all',
  Race: 'Promise.race',
};

module.exports = {
  rule: 'valid-promise-method-args',
  domain: 7 * 5,
  traces: 600,
  key: keyOf('method', 'args'),
  code: (s) =>
    [
      'declare const p: any;',
      'declare const a: any, b: any, c: any;',
      'declare const rest: any[];',
      `${CALLEE[tag(s.method)]}(${ARGS[tag(s.args)]});`,
      '',
    ].join('\n'),
};
