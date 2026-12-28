const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'const newspaper = 1;',
  Ok1: 'const klass = 1;',
  Ok2: 'const className = "a";',
  Ok3: 'a.newValue = 1;',
  Bad4: 'const newValue = 1;',
  Bad5: '(classList) => 1;',
  Bad6: 'function newThing() {} class classHelper {}',
  Bad7: 'const new_value = 1;',
};

module.exports = {
  rule: 'no-keyword-prefix',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
