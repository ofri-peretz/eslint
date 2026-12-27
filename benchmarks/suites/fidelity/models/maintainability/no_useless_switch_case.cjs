const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  EmptyBeforeDefault: 'switch (x) { case a: default: run(); }',
  Chain: 'switch (x) { case 1: case 2: default: run(); }',
  CallTest: 'switch (x) { case f(): default: run(); }',
  HasBody: 'switch (x) { case 1: one(); break; default: run(); }',
  NullCase: 'switch (x) { case null: default: run(); }',
  NoDefault: 'switch (x) { case 1: case 2: run(); }',
};

module.exports = {
  rule: 'no-useless-switch-case',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
