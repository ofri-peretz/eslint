const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Over: 'const a = 1;\nconst b = 2;\nconst c = 3;',
  AtLimit: 'const a = 1;\nconst b = 2;',
  Blank: 'const a = 1;\n\n\nconst b = 2;',
  Comments: '// one\n// two\nconst a = 1;\n/* three\n four */\nconst b = 2;',
  MultiLine: 'const a = [\n  1,\n];',
};

module.exports = {
  rule: 'max-lines',
  domain: 5,
  traces: 125,
  key: keyOf('shape'),
  config: () => ({ maximum: 2 }),
  code: (s) => src(BODY[tag(s.shape)]),
};
