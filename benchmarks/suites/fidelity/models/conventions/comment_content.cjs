const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Lower: '// reads the json',
  Proper: '// reads the JSON',
  Path: '// see src/api/url.ts',
  Span: '// pass `url` here',
  Code: '// return url;',
  Mixed: '/* Written in Javascript. */',
};

module.exports = {
  rule: 'comment-content',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
