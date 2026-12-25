const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Declare: 'let a = undefined;',
  Assign: 'a = undefined;',
  Bare: 'let a;',
  Null: 'a = null;',
  Returns: 'function f() { return undefined; }',
  Compare: 'a === undefined;',
};

module.exports = {
  rule: 'no-undefined-assignment',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
