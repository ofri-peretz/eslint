const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  TrimLeft: 's.trimLeft();',
  TrimRight: 's.trimRight();',
  TrimStart: 's.trimStart();',
  TrimEnd: 's.trimEnd();',
  Trim: 's.trim();',
  WithArg: 's.trimLeft(1);',
  Computed: 's[trimLeft]();',
  Bare: 'trimLeft();',
};

module.exports = {
  rule: 'prefer-string-trim-start-end',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
