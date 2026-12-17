const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const CALLEE = {
  PResolve: 'Promise.resolve',
  PReject: 'Promise.reject',
  PAll: 'Promise.all',
  PRace: 'Promise.race',
  PAny: 'Promise.any',
  PAllSettled: 'Promise.allSettled',
  PTry: 'Promise.try',
  PWithResolvers: 'Promise.withResolvers',
  PFoo: 'Promise.Foo',
  OtherResolve: 'other.resolve',
  PlainPromise: 'Promise',
};

module.exports = {
  rule: 'no-new-promise-static',
  domain: 11 * 2,
  traces: 500,
  key: keyOf('callee', 'newness'),
  code: (s) =>
    [
      'declare const other: any;',
      `${tag(s.newness) === 'New' ? 'new ' : ''}${CALLEE[tag(s.callee)]}(1);`,
      '',
    ].join('\n'),
};
