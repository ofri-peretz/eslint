const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Clone: 'new Date(d.getTime());',
  Direct: 'new Date(d);',
  Args: 'new Date(d.getTime(1));',
  Now: 'new Date();',
  Other: 'new Foo(d.getTime());',
};

module.exports = {
  rule: 'consistent-date-clone',
  domain: 5,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
