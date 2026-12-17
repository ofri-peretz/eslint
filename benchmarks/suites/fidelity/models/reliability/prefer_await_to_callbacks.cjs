const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const BODY = {
  FnCbParam: 'export function load(id: string, cb: () => void) {}',
  FnCallbackParam: 'export function load(id: string, callback: () => void) {}',
  CallCb: 'export function f() { callback(null, 1); }',
  ErrLastArg: 'run(path, (err: Error | null, data: number) => {});',
  ErrorLastArg: 'run(path, (error: Error | null) => {});',
  OnListener: "emitter.on('e', (err: Error) => {});",
  OnceListener: "emitter.once('e', (err: Error) => {});",
  CatchHandler: 'p.catch((err: Error) => {});',
  MapIter: 'list.map((err: Error) => err);',
  AwaitedCall:
    'export async function f() { await run(path, (x: number) => {}); }',
  NonErrLast: 'run(path, (x: number) => {});',
  PlainFn: 'export function load(id: string) {}',
};

module.exports = {
  rule: 'prefer-await-to-callbacks',
  domain: 12,
  traces: 800,
  key: keyOf('shape'),
  code: (s) =>
    [
      'declare const path: string;',
      'declare const p: Promise<number>;',
      'declare const list: Error[];',
      'declare const emitter: { on(e: string, f: (x: any) => void): void; once(e: string, f: (x: any) => void): void };',
      'declare function run(...a: any[]): any;',
      'declare function callback(...a: any[]): void;',
      BODY[tag(s.shape)],
      '',
    ].join('\n'),
};
