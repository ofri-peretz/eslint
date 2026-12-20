const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Snake: 'class my_class {}',
  Pascal: 'class MyClass {}',
  Anon: '(class {});',
  Lower: 'class foo {}',
};

module.exports = {
  rule: 'class-name',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
