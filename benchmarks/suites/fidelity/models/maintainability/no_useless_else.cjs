const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  AfterReturn: 'function f(x) { if (x) { return 1; } else { run(); } }',
  AfterThrow: 'function f(x) { if (x) { throw x; } else { run(); } }',
  AfterContinue: 'for (const x of xs) { if (x) { continue; } else { run(); } }',
  FallThrough: 'function f(x) { if (x) { run(); } else { stop(); } }',
  NoElse: 'function f(x) { if (x) { return 1; } run(); }',
  Collision:
    'function f(x) { const a = 1; if (x) { return a; } else { const b = 2; run(b); } const b = 3; return b; }',
};

module.exports = {
  rule: 'no-useless-else',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
