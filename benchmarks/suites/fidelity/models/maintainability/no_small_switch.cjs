const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  OneCase: 'switch (x) { case 1: one(); break; }',
  CaseAndDefault: 'switch (x) { case 1: one(); break; default: two(); }',
  Three: 'switch (x) { case 1: a(); break; case 2: b(); break; default: c(); }',
  Grouped: 'switch (x) { case 1: case 2: case 3: f(); }',
  Exhaustive: 'switch (x) { case 1: one(); break; default: assertNever(x); }',
};

module.exports = {
  rule: 'no-small-switch',
  domain: 5,
  traces: 125,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
