const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Index0: 'const x = a.filter((v) => v.ok)[0];',
  Shift: 'const x = a.filter((v) => v.ok).shift();',
  At0: 'const x = a.filter((v) => v.ok).at(0);',
  Destructure: 'const [x] = a.filter((v) => v.ok);',
  Destructure2: 'const [x, y] = a.filter((v) => v.ok);',
  Second: 'const x = a.filter((v) => v.ok)[1];',
  Last: 'const x = a.filter((v) => v.ok).pop();',
  Whole: 'const x = a.filter((v) => v.ok);',
  Find: 'const x = a.find((v) => v.ok);',
  TwoArgs: 'const x = a.filter((v) => v.ok, ctx)[0];',
};

module.exports = {
  rule: 'prefer-array-find',
  domain: 10,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
