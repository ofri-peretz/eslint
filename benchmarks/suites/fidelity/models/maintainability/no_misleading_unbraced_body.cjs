const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const HEAD = {
  If: 'if (c) one();',
  For: 'for (let i = 0; i < n; i++) one();',
  ForIn: 'for (const k in o) one();',
  ForOf: 'for (const x of xs) one();',
  While: 'while (c) one();',
  IfElse: 'if (c) one(); else three();',
  Braced: 'if (c) {\n    one();\n  }',
};

module.exports = {
  rule: 'no-misleading-unbraced-body',
  domain: 7 * 4,
  traces: 300,
  key: keyOf('owner', 'follower'),
  code: (s) => {
    // The owner sits at 4 spaces inside `if (z) {`; the next statement is placed relative to it.
    const owner = HEAD[tag(s.owner)];
    const tail = {
      Indented: '\n      two();',
      Aligned: '\n    two();',
      Dedented: '\n  two();',
      SameLine: ' two();',
    }[tag(s.follower)];
    return src(
      'declare const z: boolean;',
      'declare const c: boolean;',
      'declare const n: number;',
      'declare const o: object;',
      'declare const xs: number[];',
      'declare function one(): void;',
      'declare function two(): void;',
      'declare function three(): void;',
      'export function f(): void {',
      '  if (z) {',
      `    ${owner}${tail}`,
      '  }',
      '}',
    );
  },
};
