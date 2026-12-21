const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Substr: 's.substr(1);',
  Substring: 's.substring(1, 3);',
  SubstrLen: 's.substr(1, 3);',
  Slice: 's.slice(1, 3);',
  Computed: 's[substr](1);',
  Bare: 'substr(1);',
  SubstringVar: 's.substring(a);',
};

module.exports = {
  rule: 'prefer-string-slice',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
