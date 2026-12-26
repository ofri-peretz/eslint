const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Or: 'const a = { ...(x || {}) };',
  Nullish: 'const a = { ...(x ?? {}) };',
  Plain: 'const a = { ...x };',
  NonEmpty: 'const a = { ...(x || { b: 1 }) };',
  And: 'const a = { ...(x && {}) };',
  Created: 'const a = { ...(x || Object.create(null)) };',
};

module.exports = {
  rule: 'no-useless-fallback-in-spread',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
