const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Then: 'p.then(log);',
  Catch: 'p.catch(log);',
  Finally: 'p.finally(log);',
  ThenChain: 'p.then(a).catch(b);',
  VoidDiscard: 'void p.then(log);',
  NoArgs: 'p.then();',
  Await: 'await p;',
};

module.exports = {
  rule: 'prefer-await',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
