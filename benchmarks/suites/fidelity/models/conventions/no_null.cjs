const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'const a = undefined;',
  Ok1: 'a == null;',
  Ok2: 'a !== null;',
  Ok3: 'Object.create(null);',
  Bad4: 'const a = null;',
  Bad5: 'function f() { return null; }',
  Bad6: 'f(null);',
};

module.exports = {
  rule: 'no-null',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
