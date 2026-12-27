const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  SetArg: 'new Set([1, 2].values().toArray());',
  ForOf: 'for (const x of Iterator.from(src).map(f).toArray()) {}',
  Spread: 'const all = [...new Map().keys().toArray()];',
  NoToArray: 'new Set([1, 2].values());',
  Variable: 'for (const x of it.toArray()) {}',
  Kept: 'const all = [1, 2].values().toArray();',
};

module.exports = {
  rule: 'no-useless-iterator-to-array',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
