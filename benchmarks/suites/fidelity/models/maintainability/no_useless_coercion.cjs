const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  StringLiteral: "String('a');",
  NumberPlus: 'Number(+x);',
  BooleanCompare: 'Boolean(a === b);',
  Template: "const s = `${'a'}`;",
  IfTest: 'if (!!x) {}',
  StringVariable: 'String(x);',
  NumberMinus: 'Number(a - b);',
  CastValue: 'const y = !!x;',
  NewString: "new String('a');",
};

module.exports = {
  rule: 'no-useless-coercion',
  domain: 9,
  traces: 225,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
