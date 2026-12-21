const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-redundant-comparison',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      Transitive: src(
        'declare const a: number, b: number;',
        'if (a === b && a === 1 && b === 1) {}',
      ),
      Independent: src(
        'declare const a: number, b: number, c: number;',
        'if (a === b && c === 1) {}',
      ),
      NoLink: src('declare const a: number;', 'if (a === 1 && a === 1) {}'),
      Disjoint: src(
        'declare const a: number, b: number;',
        'if (a === b && a === 1 && b === 2) {}',
      ),
      NotAnd: src(
        'declare const a: number, b: number;',
        'if (a === b || (a === 1 && b === 1)) {}',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
