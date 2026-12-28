const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'if (a.length > 0) {}',
  Ok1: 'const n = a.length || 1;',
  Ok2: 'if (a.count) {}',
  Ok3: 'if (a[length]) {}',
  Bad4: 'if (a.length) {}',
  Bad5: 'const e = !a.size;',
  Bad6: 'a.length ? 1 : 2;',
  Bad7: 'if (x && a.length) {}',
};

module.exports = {
  rule: 'explicit-length-check',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
