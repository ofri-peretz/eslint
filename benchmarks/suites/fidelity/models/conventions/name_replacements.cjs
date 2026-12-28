const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'const button = 1; function request(response) {}',
  Ok1: 'const errand = 1;',
  Ok2: 'const x = { btn: 1 };',
  Ok3: 'const { btn } = a;',
  Bad4: 'const btn = 1;',
  Bad5: 'const submitBtn = 1;',
  Bad6: 'function f(req, res = 1, ...args) {}',
  Bad7: '(err) => 1; try {} catch (e) {}',
};

module.exports = {
  rule: 'name-replacements',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
