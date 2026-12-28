const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  GetOnly:
    'class B {\n  get v() { return 1; }\n  set v(x) {}\n}\nexport class A extends B {\n  get v() { return 2; }\n}',
  SetOnly:
    'class B {\n  get v() { return 1; }\n  set v(x) {}\n}\nexport class A extends B {\n  set v(x) {}\n}',
  Both: 'class B {\n  get v() { return 1; }\n  set v(x) {}\n}\nexport class A extends B {\n  get v() { return 2; }\n  set v(x) {}\n}',
  ReadOnly:
    'class B {\n  get v() { return 1; }\n}\nexport class A extends B {\n  get v() { return 2; }\n}',
  Imported:
    'import B from "b";\nexport class A extends B {\n  get v() { return 2; }\n}',
};

module.exports = {
  rule: 'no-incomplete-accessor-override',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
