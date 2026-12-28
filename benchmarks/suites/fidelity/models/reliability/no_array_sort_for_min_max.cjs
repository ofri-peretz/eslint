const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  First: 'const a = [3, 1];\nexport const x = a.toSorted((p, q) => p - q)[0];',
  Bracket:
    'const a = [3, 1];\nexport const x = a["toSorted"]((p, q) => p - q)[0];',
  AtLast:
    'const a = [3, 1];\nexport const x = a.toSorted((p, q) => q - p).at(-1);',
  Middle: 'const a = [3, 1];\nexport const x = a.toSorted((p, q) => p - q)[1];',
  Strings:
    'const a = ["b"];\nexport const x = a.toSorted((p, q) => p.localeCompare(q))[0];',
  Reused:
    'const a = [3, 1];\nexport const x = a.sort((p, q) => p - q)[0];\nexport const y = a;',
};

module.exports = {
  rule: 'no-array-sort-for-min-max',
  domain: 6,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
