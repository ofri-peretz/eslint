const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-await',
  domain: 6,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      LiteralAwait: src('async function f() { await 1; }'),
      ArrayAwait: src('async function f() { await [1, 2]; }'),
      AwaitOfAwait: src(
        'async function f(p: Promise<number>) { await (await p); }',
      ),
      SequenceLiteral: src(
        'async function f(p: Promise<number>) { await (p, 1); }',
      ),
      CallAwait: src(
        'declare function g(): Promise<number>;',
        'async function f() { await g(); }',
      ),
      IdentifierAwait: src('async function f(p: Promise<number>) { await p; }'),
    }[tag(s.scenario)];
    return code;
  },
};
