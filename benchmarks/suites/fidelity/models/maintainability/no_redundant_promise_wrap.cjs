const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const NAME = {
  Resolve: 'resolve',
  Reject: 'reject',
  All: 'all',
  OtherObject: 'resolve',
};
const ARG = {
  Resolve: 'value',
  Reject: 'reason',
  All: '[load()]',
  OtherObject: 'value',
};

/** The statements that return `call` from the function body. */
const BODY = {
  Direct: (c) => [`return ${c};`],
  InTryCatch: (c) => [
    'try {',
    `  return ${c};`,
    '} catch (err) {',
    '  log(err);',
    '}',
  ],
  InTryFinally: (c) => [
    'try {',
    `  return ${c};`,
    '} finally {',
    '  log(null);',
    '}',
  ],
  InCatch: (c) => [
    'try {',
    '  log(null);',
    '} catch (err) {',
    `  return ${c};`,
    '}',
  ],
  AsValue: (c) => [`const p = ${c};`, 'return p;'],
  NestedCallback: (c) => ['return [1].map(() => {', `  return ${c};`, '});'],
};

const indent = (lines) => lines.map((l) => `    ${l}`);

const FN = {
  AsyncFn: (b) => ['export async function f() {', ...indent(b), '}'],
  AsyncMethod: (b) => [
    'export class C {',
    '  async m() {',
    ...indent(b),
    '  }',
    '}',
  ],
  AsyncArrowBlock: (b) => [
    'export const f = async () => {',
    ...indent(b),
    '};',
  ],
  AsyncArrowExpr: (_b, c) => [`export const f = async () => ${c};`],
  ThenFn: (b) => ['load().then(function () {', ...indent(b), '});'],
  ThenArrowExpr: (_b, c) => [`load().then(() => ${c});`],
  SyncFn: (b) => ['export function f() {', ...indent(b), '}'],
  SyncArrowExpr: (_b, c) => [`export const f = () => ${c};`],
  AsyncGen: (b) => ['export async function* f() {', ...indent(b), '}'],
};

module.exports = {
  rule: 'no-redundant-promise-wrap',
  // 6 block-bodied functions x 6 positions + 3 expression-bodied arrows, x 4 methods x 2 spellings.
  domain: (6 * 6 + 3) * 4 * 2,
  traces: 2500,
  key: keyOf('fn', 'method', 'spelling', 'position'),
  code: (s) => {
    const m = tag(s.method);
    const obj = m === 'OtherObject' ? 'Q' : 'Promise';
    const callee =
      tag(s.spelling) === 'Dot' ? `${obj}.${NAME[m]}` : `${obj}['${NAME[m]}']`;
    const call = `${callee}(${ARG[m]})`;
    return src(
      'declare const value: number;',
      'declare const reason: Error;',
      'declare function load(): Promise<number>;',
      'declare function log(e: unknown): void;',
      'declare const Q: { resolve(v: unknown): Promise<unknown> };',
      FN[tag(s.fn)](BODY[tag(s.position)](call), call),
    );
  },
};
