const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const VALUE = { True: 'true', False: 'false', Other: 'x' };

module.exports = {
  rule: 'prefer-direct-boolean-return',
  domain: 3 * 3 * 3 * 3 * 2,
  traces: 1500,
  key: keyOf('shape', 'first', 'second', 'branch', 'context'),
  code: (s) => {
    const ret = (v) => `return ${VALUE[tag(v)]};`;
    const then = {
      Bare: ret(s.first),
      Braced: `{ ${ret(s.first)} }`,
      BracedWithExtra: `{ log(); ${ret(s.first)} }`,
    }[tag(s.branch)];
    const pair = {
      IfElse: `if (c) ${then} else { ${ret(s.second)} }`,
      IfThenNext: `if (c) ${then} ${ret(s.second)}`,
      ElseIfChain: `if (z) { return x; } else if (c) ${then} else { ${ret(s.second)} }`,
    }[tag(s.shape)];
    const body =
      tag(s.context) === 'SwitchCase'
        ? `switch (k) { case 1: ${pair} } return x;`
        : pair;
    return src(
      'declare const x: boolean;',
      'declare function log(): void;',
      'export function f(c: boolean, z: boolean, k: number): boolean {',
      `  ${body}`,
      '}',
    );
  },
};
