const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  MethodFirst: 'class A { f() {} d; }',
  FieldFirst: 'class A { d; f() {} }',
  StaticLast: 'class A { d; static s; }',
  Full: 'class A { static s; #p; d; constructor() {} #q() {} f() {} }',
  Depends: 'class A { static {} static a = this.x; }',
  Constructor: 'class A { constructor() {} d; }',
};

module.exports = {
  rule: 'consistent-class-member-order',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
