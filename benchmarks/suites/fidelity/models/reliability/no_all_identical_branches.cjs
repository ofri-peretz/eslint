const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LINE = {
  IfElse: 'if (a) { save(); } else { save(); }',
  Chain: 'if (a) { save(); } else if (b) { save(); } else { save(); }',
  SwitchDefault: 'switch (k) { case 1: save(); break; default: save(); }',
  Ternary: 'export const v = a ? k : k;',
  NoElse: 'if (a) { save(); } else if (b) { save(); }',
  NoDefault: 'switch (k) { case 1: save(); break; case 2: save(); break; }',
  Differ: 'if (a) { save(); } else { drop(); }',
  Empty: 'if (a) {} else {}',
};

const PRELUDE = [
  'declare const a: boolean;',
  'declare const b: boolean;',
  'declare function save(): void;',
  'declare function log(): void;',
  'declare function drop(): void;',
  'declare const k: number;',
];

module.exports = {
  rule: 'no-all-identical-branches',
  domain: 8,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    `${PRELUDE.join('\n')}\nexport function f() {\n  ${LINE[tag(s.shape)]}\n}\n`,
};
