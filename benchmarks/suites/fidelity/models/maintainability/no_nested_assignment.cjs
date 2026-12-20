const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Statement: 'a = 1;',
  Chained: 'a = b = 1;',
  WhileRead: 'while ((m = re.exec(s)) !== null) {}',
  IfTest: 'if ((a = b)) {}',
  CallArgument: 'f(a = 1);',
  Return: 'function f() { return (a = 1); }',
};

module.exports = {
  rule: 'no-nested-assignment',
  domain: 6,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
