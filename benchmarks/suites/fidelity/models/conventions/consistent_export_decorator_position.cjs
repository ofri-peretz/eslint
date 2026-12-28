const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: '@a export class A {}',
  Bad1: 'export @a class A {}',
  Bad2: 'export default @a class A {}',
  Bad3: '@a\n@b export class A {}',
  Ok0: '@a\nexport class A {}',
  Ok1: '@a\n@b\nexport default class A {}',
  Ok2: 'export class A {}',
  Ok3: '@a class A {}\nexport { A };',
};

module.exports = {
  rule: 'consistent-export-decorator-position',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
