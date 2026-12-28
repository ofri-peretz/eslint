const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  ForOfBigIf: 'for (const x of xs) { if (x.ok) { a(x); b(x); } }',
  WhileBigIf: 'while (m()) { if (r()) { a(); b(); } }',
  OneStatement: 'for (const x of xs) { if (x.ok) { a(x); } }',
  HasElse: 'for (const x of xs) { if (x.ok) { a(); b(); } else { c(); } }',
  EndsInBreak: 'for (const x of xs) { if (x.ok) { a(); break; } }',
  IfNotLast: 'for (const x of xs) { if (x.ok) { a(); b(); } log(); }',
};

module.exports = {
  rule: 'prefer-continue',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
