const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Timer:
    'const c = new AbortController(); setTimeout(() => c.abort(), 5000); use(c.signal);',
  Handle:
    'const c = new AbortController(); const t = setTimeout(() => c.abort(), 5000); use(c.signal);',
  Reason:
    'const c = new AbortController(); setTimeout(() => c.abort(new Error("x")), 5000); use(c.signal);',
  Other:
    'const c = new AbortController(); setTimeout(() => done(), 5000); use(c.signal);',
  Manual:
    'const c = new AbortController(); setTimeout(() => c.abort(), 5000); stop.addEventListener("x", () => c.abort()); use(c.signal);',
  Native: 'use(AbortSignal.timeout(5000));',
};

module.exports = {
  rule: 'prefer-abort-signal-timeout',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
