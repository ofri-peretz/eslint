const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  MapCall: 'const a = [1, 2, 3]; a.map(log);',
  Filter: 'const a = [1, 2, 3]; a.filter(isOdd);',
  Slice: 'const a = [1, 2, 3]; a.slice(1);',
  ForEach: 'const a = [1, 2, 3]; a.forEach(log);',
  Voided: 'const a = [1, 2, 3]; void a.map(log);',
  Used: 'const a = [1, 2, 3]; const b = a.map(log);',
  UnknownReceiver: 'function f(x) { x.map(log); }',
};

module.exports = {
  rule: 'no-unused-builtin-method-return',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
