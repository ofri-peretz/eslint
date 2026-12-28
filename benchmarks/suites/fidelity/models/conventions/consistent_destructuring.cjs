const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: 'const { a } = o;\no.a;',
  Bad1: "const { a } = o;\no['a'];",
  Bad2: "const { ['a']: a } = o;\no.a;",
  Bad3: 'const { a: b } = o;\no.a;',
  Ok0: 'const { a } = o;\na;',
  Ok1: 'const { a } = o;\no.b;',
  Ok2: 'o.a;\nconst { a } = o;\n',
  Ok3: 'let { a } = o;\no.a;',
};

module.exports = {
  rule: 'consistent-destructuring',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
