const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LINE = {
  ElseIf: 'if (a) { log(); save(); } else if (b) { log(); save(); }',
  ElseRepeat:
    'if (a) { log(); save(); } else if (b) { drop(); save(); } else { log(); save(); }',
  Cases:
    'switch (k) { case 1: log(); save(); break; case 2: drop(); break; case 3: log(); save(); break; }',
  Single: 'if (a) { save(); } else if (b) { save(); }',
  Distinct: 'if (a) { log(); save(); } else if (b) { log(); drop(); }',
  Stacked: 'switch (k) { case 1: case 2: log(); save(); break; }',
  AllSame: 'if (a) { log(); save(); } else { log(); save(); }',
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
  rule: 'no-duplicate-branch-body',
  domain: 7,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    `${PRELUDE.join('\n')}\nexport function f() {\n  ${LINE[tag(s.shape)]}\n}\n`,
};
