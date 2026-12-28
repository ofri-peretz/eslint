const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  IndexUnused: 'const xs = [1]; for (const [i, v] of xs.entries()) log(v);',
  ValueUnused: 'const xs = [1]; for (const [i, v] of xs.entries()) log(i);',
  BothUsed: 'const xs = [1]; for (const [i, v] of xs.entries()) log(i, v);',
  NeitherUsed: 'const xs = [1]; for (const [i, v] of xs.entries()) log();',
  MapEntries:
    'const xs = new Map(); for (const [i, v] of xs.entries()) log(v);',
  UnknownReceiver: 'for (const [i, v] of xs.entries()) log(v);',
  Direct: 'const xs = [1]; for (const v of xs) log(v);',
};

module.exports = {
  rule: 'prefer-array-iterable-methods',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
