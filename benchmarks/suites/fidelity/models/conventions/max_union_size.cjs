const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  InlineFour: "declare function f(v: 'a' | 'b' | 'c' | 'd'): void;",
  InlineThree: "declare function f(v: 'a' | 'b' | 'c'): void;",
  Alias: "type T = 'a' | 'b' | 'c' | 'd';",
  PickKeys: "declare function f(v: Pick<O, 'a' | 'b' | 'c' | 'd'>): void;",
  Property: 'interface I { v: 1 | 2 | 3 | 4 }',
  OmitKeys: "declare function f(v: Omit<O, 'a' | 'b' | 'c' | 'd'>): void;",
};

module.exports = {
  rule: 'max-union-size',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
