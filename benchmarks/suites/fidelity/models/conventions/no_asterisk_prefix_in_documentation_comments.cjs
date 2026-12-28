const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: '/**\n  Text.\n*/\nf();',
  Ok1: '/** Text. */\nf();',
  Ok2: '/*\n * a\n */',
  Ok3: '// * a',
  Bad4: '/**\n * Text.\n * @param a\n */\nf();',
  Bad5: '/**\r\n * Text.\r\n */',
};

module.exports = {
  rule: 'no-asterisk-prefix-in-documentation-comments',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
