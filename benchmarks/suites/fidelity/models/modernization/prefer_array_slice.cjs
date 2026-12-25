const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  SpliceIndex: 'const x = a.splice(1)[0];',
  SpliceAt: 'const x = a.splice(1).at(0);',
  SpliceTwoArgs: 'const x = a.splice(1, 1)[0];',
  SliceIndex: 'const x = a.slice(1)[0];',
  SpliceStored: 'const x = a.splice(1);',
  SpliceWrite: 'a.splice(1)[0] = 1;',
  SpliceLength: 'const x = a.splice(1).length;',
};

module.exports = {
  rule: 'prefer-array-slice',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
