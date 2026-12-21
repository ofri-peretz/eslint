const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const NAME = {
  Verbed: 'getUser',
  VerbOnly: 'get',
  Lookalike: 'getter',
  Plain: 'user',
};
const INIT = {
  Str: "'x'",
  Num: '1',
  Arr: '[1]',
  Obj: '({ a: 1 })',
  Arrow: '() => 1',
  Call: 'make()',
};

module.exports = {
  rule: 'no-non-function-verb-prefix',
  domain: 24,
  traces: 960,
  key: keyOf('name', 'initializer'),
  code: (s) =>
    `declare function make(): unknown;\nexport const ${NAME[tag(s.name)]} = ${INIT[tag(s.initializer)]};\n`,
};
