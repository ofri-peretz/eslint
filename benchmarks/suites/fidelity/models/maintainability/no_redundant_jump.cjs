const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-redundant-jump',
  domain: 2 * 4 * 7 + 2 * 2 * 7,
  traces: 1200,
  key: keyOf('kind', 'container', 'position'),
  code: (s) => {
    const jump = {
      Return: 'return;',
      ReturnValue: 'return 1;',
      Continue: 'continue;',
      LabeledContinue: 'continue outer;',
    }[tag(s.kind)];
    const tail = {
      Last: `work(); ${jump}`,
      NotLast: `if (cond) { ${jump} } work();`,
      IfTail: `work(); if (cond) { log(); ${jump} }`,
      ElseTail: `work(); if (cond) { log(); } else { ${jump} }`,
      InTry: `try { work(); ${jump} } finally { log(); }`,
      InSwitch: `switch (n) { case 1: ${jump} }`,
      InLabeled: `inner: { work(); ${jump} }`,
    }[tag(s.position)];
    const loop = (head) =>
      `function f() { ${tag(s.kind) === 'LabeledContinue' ? 'outer: ' : ''}${head} { ${tail} } }`;
    const fn = {
      Function: `function f() { ${tail} }`,
      ArrowBlock: `const f = () => { ${tail} };`,
      ForOf: loop('for (const x of xs)'),
      While: loop('while (cond)'),
    }[tag(s.container)];
    return src(
      'declare const cond: boolean;',
      'declare const n: number;',
      'declare const xs: number[];',
      'declare function work(): void;',
      'declare function log(): void;',
      `export ${fn}`,
    );
  },
};
