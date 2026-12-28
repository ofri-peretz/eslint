const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: 'function f() {}\nexport default f;',
  Bad1: 'class A {}\nexport default A;',
  Bad2: 'const f = () => 1;\nexport default f;',
  Bad3: 'const f = function () {};\nexport default f;',
  Ok0: 'export default function f() {}',
  Ok1: 'export default class A {}',
  Ok2: 'export default 1;',
  Ok3: 'export default a;',
};

module.exports = {
  rule: 'default-export-style',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
