const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'max-switch-cases',
  domain: 4,
  traces: 120,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      AtLimit: src(
        'declare const a: number;',
        'declare function f(): void;',
        'export function g() {',
        ...Array.from({ length: 30 }, (_, i) => `  if (a === ${i}) f();`).slice(
          0,
          0,
        ),
        'switch (a) {',
        ...Array.from({ length: 30 }, (_, i) => `case ${i}: f(); break;`),
        '}',
        '}',
      ),
      OverLimit: src(
        'declare const a: number;',
        'declare function f(): void;',
        'export function g() {',
        'switch (a) {',
        ...Array.from({ length: 31 }, (_, i) => `case ${i}: f(); break;`),
        '}',
        '}',
      ),
      FallThroughOnly: src(
        'declare const a: number;',
        'declare function f(): void;',
        'export function g() {',
        'switch (a) {',
        ...Array.from({ length: 40 }, (_, i) => `case ${i}:`),
        'f();',
        '}',
        '}',
      ),
      DefaultNotCounted: src(
        'declare const a: number;',
        'declare function f(): void;',
        'export function g() {',
        'switch (a) {',
        ...Array.from({ length: 30 }, (_, i) => `case ${i}: f(); break;`),
        'default: f();',
        '}',
        '}',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
