const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Starts: "const s = String(input); s.trim().startsWith('Dr.');",
  Ends: "const s = String(input); s.trim().endsWith('.js');",
  TrailingSpace: "const s = String(input); s.trim().startsWith('x ');",
  Position: "const s = String(input); s.trim().startsWith('x', 2);",
  OneSide: "const s = String(input); s.trimStart().startsWith('x');",
  UnknownReceiver: "function f(x) { x.trim().startsWith('a'); }",
};

module.exports = {
  rule: 'no-unnecessary-string-trim',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
