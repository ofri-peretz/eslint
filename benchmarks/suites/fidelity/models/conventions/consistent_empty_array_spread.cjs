const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  MixedStr: '[...(c ? [1] : "")];',
  MixedArr: '[...(c ? "a" : [])];',
  Arrays: '[...(c ? [1] : [])];',
  Strings: '[...(c ? "a" : "")];',
  Plain: '[...a];',
};

module.exports = {
  rule: 'consistent-empty-array-spread',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
