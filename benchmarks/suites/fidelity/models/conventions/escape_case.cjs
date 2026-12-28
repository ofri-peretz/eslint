const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: "'\\xaf';",
  Bad1: "'\\uabcd';",
  Bad2: "'\\u{1f600}';",
  Bad3: "'\\\\\\xaf';",
  Ok0: "'\\xAF \\uABCD \\u{1F600}';",
  Ok1: "'\\\\xaf';",
  Ok2: "'\\cj';",
  Ok3: '`\\cj`;',
};

module.exports = {
  rule: 'escape-case',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
