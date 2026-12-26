const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  DoubleBang: 'const a = [1, 2, 3]; a.filter((u) => !!u.active);',
  BooleanCall: 'const a = [1, 2, 3]; a.some((u) => Boolean(u.role));',
  Return: 'const a = [1, 2, 3]; a.find(function (u) { return !!u.id; });',
  Plain: 'const a = [1, 2, 3]; a.filter((u) => u.active);',
  BareWrapper: 'const a = [1, 2, 3]; a.filter((u) => !!u);',
  PartOfResult: 'const a = [1, 2, 3]; a.filter((u) => !!u.a && u.b);',
  DeclaredType: 'const a = [1, 2, 3]; a.filter((u): boolean => !!u.active);',
  UnknownReceiver: 'function f(x) { x.filter((u) => !!u.a); }',
};

module.exports = {
  rule: 'no-useless-boolean-cast',
  domain: 8,
  traces: 200,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
