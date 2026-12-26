const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  EmptyArray: 'new Set([]);',
  Null: 'new Map(null);',
  Undefined: 'new Set(undefined);',
  EmptyString: "new Set('');",
  Fallback: 'new Set(items ?? []);',
  Variable: 'new Set(items);',
  WeakFallback: 'new WeakSet(items ?? []);',
  Shadowed: 'class Set {} new Set([]);',
};

module.exports = {
  rule: 'no-useless-collection-argument',
  domain: 8,
  traces: 200,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
