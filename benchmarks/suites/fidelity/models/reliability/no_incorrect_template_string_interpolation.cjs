const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  InScope: 'const name = 1;\nexport const x = `Hello {name}`;',
  Member: 'const user = {};\nexport const x = `Hello {user.name}`;',
  NoBinding: 'export const x = `/users/{id}`;',
  Correct: 'const name = 1;\nexport const x = `Hello ${name}`;',
  Tagged: 'const name = 1;\nexport const x = tag`{name}`;',
};

module.exports = {
  rule: 'no-incorrect-template-string-interpolation',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
