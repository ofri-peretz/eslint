const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  FromMapInline: 'const x = Array.from(a).map((v) => v);',
  FromMapRef: 'const x = Array.from(a).map(f);',
  FromWithMapper: 'const x = Array.from(a, f);',
  FromMapThisArg: 'const x = Array.from(a).map(f, c);',
  BufferFromMap: 'const x = Buffer.from(a).map(f);',
  ShadowedArray: 'const Array = X; const x = Array.from(a).map(f);',
  PlainMap: 'const x = a.map(f);',
};

module.exports = {
  rule: 'prefer-array-from-map',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
