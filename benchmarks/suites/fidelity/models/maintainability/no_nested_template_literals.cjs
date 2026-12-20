const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Plain: 'const s = `a ${b}`;',
  InnerNoSubstitution: 'const s = `a ${`b`}`;',
  InnerOnOwnLines: 'const s = `a ${\n  `b ${c}`\n}`;',
  Nested: 'const s = `a ${`b ${c}`}`;',
  InCall: 'const s = `a ${f(`b ${c}`)}`;',
};

module.exports = {
  rule: 'no-nested-template-literals',
  domain: 5,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
