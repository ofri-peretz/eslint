const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'const a = this.b;',
  Ok1: 'const { a } = this;',
  Ok2: 'a.b = this;',
  Ok3: 'let a;',
  Bad4: 'const self = this;',
  Bad5: 'let that; that = this;',
};

module.exports = {
  rule: 'no-this-assignment',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
