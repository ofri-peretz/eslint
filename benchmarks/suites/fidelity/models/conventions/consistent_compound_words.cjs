const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Split: 'const callBack = 1;',
  Joined: 'const callback = 1;',
  Constant: 'const CALL_BACK = 1;',
  Borrowed: 'const { callBack } = x;',
  Suffix: 'const userPassWord = 1;',
  Longer: 'const callBacking = 1;',
};

module.exports = {
  rule: 'consistent-compound-words',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
