const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Shift: 'const a = [1, 2, 3]; a.splice(0, 1);',
  Pop: 'const a = [1, 2, 3]; a.splice(-1, 1);',
  Unshift: "const a = [1, 2, 3]; a.splice(0, 0, 'x');",
  Push: "const a = [1, 2, 3]; a.splice(a.length, 0, 'x');",
  Clear: 'const a = [1, 2, 3]; a.splice(0);',
  ResultUsed: 'const a = [1, 2, 3]; const x = a.splice(0, 1);',
  Middle: 'const a = [1, 2, 3]; a.splice(1, 1);',
  UnknownReceiver: 'function f(x) { x.splice(0, 1); }',
};

module.exports = {
  rule: 'no-unnecessary-splice',
  domain: 8,
  traces: 200,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
