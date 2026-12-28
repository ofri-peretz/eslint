const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: '// This is a whole sentence.\nf();',
  Ok1: '// This is one.\n// and this is another',
  Ok2: '// const a = b\n// return a',
  Ok3: '// This is a long\n\n// sentence here',
  Bad4: '// This sentence is split\n// across two lines.\nf();',
  Bad5: '// This sentence is split\n// across more than\n// two lines.',
};

module.exports = {
  rule: 'no-manually-wrapped-comments',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
