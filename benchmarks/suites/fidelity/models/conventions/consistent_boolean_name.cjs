const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Literal: 'const open = true;',
  Prefixed: 'const isOpen = true;',
  Compare: 'const same = a === b;',
  Number: 'const count = 1;',
  Typed: 'let ready: boolean;',
  Constant: 'const IS_OPEN = true;',
};

module.exports = {
  rule: 'consistent-boolean-name',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
