const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Thrice: 'let a: A | B | C; let b: A | B | C; let c: A | B | C;',
  Twice: 'let a: A | B | C; let b: A | B | C;',
  Reordered: 'let a: A | B | C; let b: C | B | A; let c: B | A | C;',
  Nullable:
    'let a: A | null | undefined; let b: A | null | undefined; let c: A | null | undefined;',
  Aliased: 'type X = A | B | C; type Y = A | B | C; type Z = A | B | C;',
  Pair: 'let a: A | B; let b: A | B; let c: A | B;',
};

module.exports = {
  rule: 'use-type-alias',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
