const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const OPT = {
  Unset: undefined,
  Plain: { regularExpression: 'FIXME' },
  Insensitive: { regularExpression: 'FIXME', flags: 'i' },
};
const COMMENT = {
  LineUpper: '// FIXME later',
  BlockUpper: '/* FIXME later */',
  LineLower: '// fixme later',
  NoMatch: '// all good',
};

module.exports = {
  rule: 'comment-regex',
  domain: 12,
  traces: 480,
  key: keyOf('opt', 'comment'),
  config: (s) => OPT[tag(s.opt)],
  code: (s) => `${COMMENT[tag(s.comment)]}\nexport const x = 1;\n`,
};
