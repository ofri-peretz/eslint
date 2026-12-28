const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Length: 'const a = [1, 2, 3]; a.slice(1, a.length);',
  Infinity: 'const a = [1, 2, 3]; a.slice(1, Infinity);',
  PositiveInfinity:
    'const a = [1, 2, 3]; a.slice(1, Number.POSITIVE_INFINITY);',
  NoEnd: 'const a = [1, 2, 3]; a.slice(1);',
  RealEnd: 'const a = [1, 2, 3]; a.slice(1, 2);',
  UnknownReceiver: 'function f(x) { x.slice(1, x.length); }',
};

module.exports = {
  rule: 'no-unnecessary-slice-end',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
