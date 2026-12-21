const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-boolean-comparison',
  domain: 6,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      NegatedEqTrue: src('declare const a: boolean;', 'x = !a === true;'),
      ComparisonFalse: src(
        'declare const a: number;',
        'x = (a > 1) === false;',
      ),
      ReversedNegated: src('declare const a: boolean;', 'x = false === !a;'),
      PlainVariable: src('declare const a: boolean;', 'x = a === true;'),
      LooseEquality: src('declare const a: boolean;', 'x = !a == true;'),
      LiteralOther: src('x = 1 === true;'),
    }[tag(s.scenario)];
    return code;
  },
};
