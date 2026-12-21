const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Two: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); use(c.signal);',
  One: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); use(c.signal);',
  Same: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); a.addEventListener("abort", () => c.abort()); use(c.signal);',
  Extra:
    'const c = new AbortController(); a.addEventListener("abort", () => { log(); c.abort(); }); b.addEventListener("abort", () => c.abort()); use(c.signal);',
  Manual:
    'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); stop.onclick = () => c.abort(); use(c.signal);',
  Native: 'use(AbortSignal.any([a, b]));',
};

module.exports = {
  rule: 'prefer-abort-signal-any',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
