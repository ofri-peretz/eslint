const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  MapRead: 'const m = new Map();\nexport const x = (k) => m[k];',
  SetWrite: 'const m = new Set();\nm["a"] = 1;\nexport { m };',
  Member: 'const m = new Map();\nexport const x = m["size"];',
  Object: 'const m = {};\nexport const x = (k) => m[k];',
  Get: 'const m = new Map();\nexport const x = (k) => m.get(k);',
};

module.exports = {
  rule: 'no-collection-bracket-access',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
