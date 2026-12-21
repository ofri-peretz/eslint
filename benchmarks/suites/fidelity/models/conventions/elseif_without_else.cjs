const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  IfOnly: 'if (a) { f(); }',
  IfElse: 'if (a) { f(); } else { g(); }',
  ElseIf: 'if (a) { f(); } else if (b) { g(); }',
  ElseIfElse: 'if (a) { f(); } else if (b) { g(); } else { h(); }',
  TwoElseIf: 'if (a) { f(); } else if (b) { g(); } else if (c) { h(); }',
  ElseBlockIf: 'if (a) { f(); } else { if (b) { g(); } }',
};

module.exports = {
  rule: 'elseif-without-else',
  domain: 6,
  traces: 300,
  key: keyOf('chain'),
  code: (s) =>
    `declare const a: boolean, b: boolean, c: boolean;\ndeclare function f(): void;\ndeclare function g(): void;\ndeclare function h(): void;\n${CODE[tag(s.chain)]}\n`,
};
