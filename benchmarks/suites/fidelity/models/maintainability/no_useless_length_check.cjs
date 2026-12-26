const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  AndSome:
    'const a = [1, 2, 3]; const r = a.length > 0 && a.some((x) => x > 1);',
  OrEvery:
    'const a = [1, 2, 3]; const r = a.length === 0 || a.every((x) => x > 1);',
  IfLoop:
    'const a = [1, 2, 3]; if (a.length > 0) { for (const x of a) use(x); }',
  AndEvery:
    'const a = [1, 2, 3]; const r = a.length > 0 && a.every((x) => x > 1);',
  OrSome:
    'const a = [1, 2, 3]; const r = a.length === 0 || a.some((x) => x > 1);',
  UnknownReceiver: 'function f(x) { return x.length > 0 && x.some((v) => v); }',
  UnknownCallback: 'const a = [1, 2, 3]; const r = a.length > 0 && a.some(fn);',
};

module.exports = {
  rule: 'no-useless-length-check',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
