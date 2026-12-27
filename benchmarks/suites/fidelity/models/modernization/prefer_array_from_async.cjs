const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  PushElement:
    'async function f(it) { const o = []; for await (const x of it) o.push(x); }',
  PushAwaited:
    'async function f(it) { const o = []; for await (const x of it) o.push(await g(x)); }',
  SyncLoop: 'function f(it) { const o = []; for (const x of it) o.push(x); }',
  TwoStatements:
    'async function f(it) { const o = []; for await (const x of it) { g(x); o.push(x); } }',
  NonEmptyInit:
    'async function f(it) { const o = [1]; for await (const x of it) o.push(x); }',
  LetArray:
    'async function f(it) { let o = []; for await (const x of it) o.push(x); }',
  FromAsync: 'async function f(it) { const o = await Array.fromAsync(it); }',
};

module.exports = {
  rule: 'prefer-array-from-async',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
