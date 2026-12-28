const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: 'const f = () => 1;',
  Bad1: 'const f = function () {};',
  Ok0: 'function f() {}',
  Ok1: 'export const f = () => 1;',
  Ok2: 'export default () => 1;',
  Ok3: 'a.map((x) => x);',
};

module.exports = {
  rule: 'consistent-function-style',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
