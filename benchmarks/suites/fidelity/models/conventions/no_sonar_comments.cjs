const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Line: 'a(); // NOSONAR',
  Block: 'a(); /* NOSONAR */',
  Lower: 'a(); // nosonar',
  Plain: 'a(); // note',
  String: "a('NOSONAR');",
  Word: 'a(); // NOSONARLINT',
};

module.exports = {
  rule: 'no-sonar-comments',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
