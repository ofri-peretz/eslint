const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const KIND = {
  VoidDecl: 'function f() { g(); }',
  BareReturn: 'function f() { return; }',
  ReturnInNested: 'function f() { const k = () => { return 1; }; k(); }',
  ReturnsValue: 'function f() { return 1; }',
  Async: 'async function f() { g(); }',
  Generator: 'function* f() { yield 1; }',
  ExprArrow: 'const f = () => g();',
};
const USE = {
  Assigned: (c) => `const x = ${c};`,
  AssignedCast: (c) => `const x = ${c} as unknown;`,
  Arg: (c) => `h(${c});`,
  Cond: (c) => `if (${c}) { g(); }`,
  Member: (c) => `${c}.x;`,
  Binary: (c) => `const y = ${c} + 1;`,
  Forward: (c) => `return ${c};`,
  Statement: (c) => `${c};`,
  Guard: (c) => `ok && ${c};`,
  Ternary: (c) => `ok ? ${c} : 0;`,
  Switch: (c) => `switch (${c}) {}`,
  For: (c) => `for (; ${c}; ) {}`,
  DoWhile: (c) => `do {} while (${c});`,
};

module.exports = {
  rule: 'no-void-result-use',
  domain: 7 * 13 * 2,
  traces: 4000,
  key: keyOf('kind', 'use', 'call'),
  code: (s) => {
    const call = tag(s.call) === 'Optional' ? 'f?.()' : 'f()';
    return [
      'declare function g(): void;',
      'declare function h(v: unknown): void;',
      'declare const ok: boolean;',
      KIND[tag(s.kind)],
      'export function main() {',
      `  ${USE[tag(s.use)](call)}`,
      '}',
      '',
    ].join('\n');
  },
};
