const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  SetValues: 'for (const x of new Set(a).values()) use(x);',
  MapEntries: 'for (const e of new Map(a).entries()) use(e);',
  ArrayValues: 'for (const x of [1].values()) use(x);',
  MapValues: 'for (const x of new Map(a).values()) use(x);',
  ArrayKeys: 'for (const x of [1].keys()) use(x);',
  Direct: 'for (const x of new Set(a)) use(x);',
};

module.exports = {
  rule: 'prefer-direct-iteration',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
