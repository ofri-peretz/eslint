const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Any: 'type A = string & any;',
  Never: 'type A = string & never;',
  Null: 'type A = B & null;',
  Real: 'type A = B & C;',
  Generic: 'type A<T> = T & {};',
  Union: 'type A = string | number;',
};

module.exports = {
  rule: 'no-useless-intersection',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
