const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Push: 'const a = [1];\na.push(2);\nexport { a };',
  Bracket: 'const a = [1];\na["push"](2);\nexport { a };',
  SelfRead: 'const a = [1];\na.push(a.length);\nexport { a };',
  Later: 'const a = [1];\nuse(a);\na.push(2);',
};

module.exports = {
  rule: 'no-immediate-mutation',
  domain: 4,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
