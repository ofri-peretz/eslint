const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Statement: 'i++;',
  Index: 'a[i++];',
  ForUpdate: 'for (;; i++) {}',
  ForSequence: 'for (;; i++, j--) {}',
  Argument: 'f(--i);',
  Condition: 'if (i++ > 1) {}',
};

module.exports = {
  rule: 'no-nested-incdec',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
