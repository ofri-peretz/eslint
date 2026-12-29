const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  OneLine: "const s = 'a' + 'b';",
  Templates: 'const s = `a` + `b`;',
  SplitLines: "const s = 'a' +\n  'b';",
  Variable: "const s = p + 'b';",
  Numbers: 'const n = 1 + 2;',
  Placeholder: "const s = '$' + '{a}';",
};

module.exports = {
  rule: 'no-useless-concat',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
