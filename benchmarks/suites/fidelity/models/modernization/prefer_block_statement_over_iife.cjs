const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  ArrowIife: '(() => { const x = 1; log(x); })();',
  FunctionIife: '(function () { let t = 1; log(t); })();',
  ReturnIife: '(function () { return 1; })();',
  VarIife: '(function () { var x = 1; })();',
  AsyncIife: '(async () => { await f(); })();',
  ArgIife: '(function (a) { log(a); })(1);',
  ThisFunction: '(function () { log(this); })();',
};

module.exports = {
  rule: 'prefer-block-statement-over-iife',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
