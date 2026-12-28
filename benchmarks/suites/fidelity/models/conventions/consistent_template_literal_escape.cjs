const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: '`$\\{a}`;',
  Bad1: '`\\$\\{a}`;',
  Bad2: '`\\\\$\\{a}`;',
  Bad3: '`${x} $\\{a}`;',
  Ok0: '`\\${a}`;',
  Ok1: '`${a}`;',
  Ok2: '`$a \\{`;',
  Ok3: 'tag`$\\{a}`;',
};

module.exports = {
  rule: 'consistent-template-literal-escape',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
