const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  SameLine: 'if (a) {\n  one();\n} if (b) {\n  two();\n}',
  NewLine: 'if (a) {\n  one();\n}\nif (b) {\n  two();\n}',
  BothOneLine: 'if (a) one(); if (b) two();',
  AfterOtherStmt: 'const o = {\n  k: 1,\n}; if (b) {\n  two();\n}',
  ElseIfChain: 'if (a) {\n  one();\n} else if (b) {\n  two();\n}',
  AfterIfWithElse:
    'if (a) {\n  one();\n} else {\n  three();\n} if (b) {\n  two();\n}',
};

module.exports = {
  rule: 'no-same-line-if',
  domain: 6,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    src(
      'declare const a: boolean;',
      'declare const b: boolean;',
      'declare function one(): void;',
      'declare function two(): void;',
      'declare function three(): void;',
      'export function f(): void {',
      BODY[tag(s.shape)],
      '}',
    ),
};
