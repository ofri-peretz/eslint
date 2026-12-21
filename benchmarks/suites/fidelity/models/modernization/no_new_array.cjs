const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Num: 'new Array(3);',
  Ident: 'new Array(n);',
  Str: "new Array('a');",
  Empty: 'new Array();',
  Two: 'new Array(1, 2);',
  Spread: 'new Array(...a);',
  NoNew: 'Array(3);',
  Literal: '[3];',
};

module.exports = {
  rule: 'no-new-array',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
