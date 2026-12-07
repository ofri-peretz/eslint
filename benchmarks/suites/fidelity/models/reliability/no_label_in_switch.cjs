const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LINE = {
  InCase: 'switch (k) { case 1: save(); break; two: drop(); break; }',
  FirstInCase: 'switch (k) { case 1: two: drop(); }',
  InDefault: 'switch (k) { default: retry: for (;;) { break retry; } }',
  Outside: 'outer: for (;;) { switch (k) { case 1: break outer; } }',
  InBlock: 'switch (k) { case 1: { inner: for (;;) { break inner; } } }',
  Plain: 'switch (k) { case 1: save(); break; case 2: drop(); }',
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
  rule: 'no-label-in-switch',
  domain: 6,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    `${PRELUDE.join('\n')}\nexport function f() {\n  ${LINE[tag(s.shape)]}\n}\n`,
};
