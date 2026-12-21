const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  CallMap: 'Map();',
  CallError: 'Error();',
  CallDate: 'Date();',
  NewString: 'new String(a);',
  NewNumber: 'new Number(a);',
  NewMap: 'new Map();',
  CallString: 'String(a);',
  CallNumber: 'Number(a);',
  Other: 'Foo();',
};

module.exports = {
  rule: 'new-for-builtins',
  domain: 9,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
