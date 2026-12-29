const { tag } = require('../../lib.cjs');

const KIND = {
  Num: ['number', 'v'],
  Big: ['bigint', 'v'],
  Length: ['string[]', 'v.length'],
  Str: ['string', 'v'],
  BoolVal: ['boolean', 'v'],
  Obj: ['{ a: 1 }', 'v'],
  Compared: ['number', 'v > 0'],
  Coerced: ['number', '!!v'],
  Optional: ['number | undefined', 'v'],
};
const ENV = {
  Web: '',
  NativeImport: "import { View } from 'react-native';",
  NativeRequire: "const { View } = require('react-native');",
};
const POS = {
  Child: (e) => `export const x = <div>{${e} && <p />}</div>;`,
  Chained: (e) => `export const x = <div>{ready && ${e} && <p />}</div>;`,
  Ternary: (e) => `export const x = <div>{${e} ? <p /> : null}</div>;`,
  Outside: (e) => `export const x = ${e} && <p />;`,
};
module.exports = {
  rule: 'no-leaked-number-render',
  domain: 108, // 9 x 3 x 4
  traces: 864,
  typed: true,
  filename: 'src/app.tsx',
  files: () => ({}),
  key: (s) => ['kind', 'env', 'pos'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const [type, expr] = KIND[tag(s.kind)];
    return `${ENV[tag(s.env)]}\ndeclare const v: ${type};\ndeclare const ready: boolean;\n${POS[tag(s.pos)](expr)}\nexport {};\n`;
  },
};
