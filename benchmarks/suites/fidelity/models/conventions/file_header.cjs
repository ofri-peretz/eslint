const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Missing: 'const a = 1;',
  Matching: '// Copyright Acme\nconst a = 1;',
  Other: '// Notes\nconst a = 1;',
  After: 'const a = 1;\n// Copyright Acme',
  Block: '/* Copyright Acme */\nconst a = 1;',
  Empty: '',
};

module.exports = {
  rule: 'file-header',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  config: () => ({ headerFormat: 'Copyright Acme' }),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
