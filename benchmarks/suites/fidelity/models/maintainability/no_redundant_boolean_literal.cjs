const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-redundant-boolean-literal',
  domain: 8,
  traces: 240,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      LooseEqualsTrue: src(
        'declare const a: unknown;',
        'if (a == true) {}',
        'export {};',
      ),
      StrictEqualsTrue: src(
        'declare const a: unknown;',
        'if (a === true) {}',
        'export {};',
      ),
      AndTrue: src('declare const a: boolean;', 'export const v = a && true;'),
      FalseOr: src('declare const a: boolean;', 'export const v = false || a;'),
      OrFalseAsValue: src(
        'declare const a: boolean;',
        'export const v = a || false;',
      ),
      OrFalseInIf: src(
        'declare const a: boolean;',
        'if (a || false) {}',
        'export {};',
      ),
      NotTrue: src('export const v = !true;'),
      NotVariable: src('declare const a: boolean;', 'export const v = !a;'),
    }[tag(s.scenario)];
    return code;
  },
};
