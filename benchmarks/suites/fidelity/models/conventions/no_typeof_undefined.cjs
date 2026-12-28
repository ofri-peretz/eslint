const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'a === undefined;',
  Ok1: 'typeof window === "undefined";',
  Ok2: 'let a; typeof a === "string";',
  Ok3: '!a === "undefined";',
  Bad4: 'let a; typeof a === "undefined";',
  Bad5: 'typeof a.b !== "undefined";',
  Bad6: '(a) => () => typeof a == "undefined";',
};

module.exports = {
  rule: 'no-typeof-undefined',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
