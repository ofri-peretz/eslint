const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LINE = {
  ObjMethod: 'export const o = { then(r: () => void) { r(); } };',
  Quoted: "export const o = { 'then': 1 };",
  Computed: "export const o = { ['then']: 1 };",
  ClassMethod: 'export class Q { then(r: () => void) { r(); } }',
  Exported: 'export function then() {}',
  Define: "Object.defineProperty(target, 'then', { value: 1 });",
  Call: 'p.then(() => {});',
  Destructure: 'function g() { const { then } = p; return then; } g();',
  Local: 'function f() { const then = 1; return then; } f();',
  Other: 'export const o = { next() {} };',
};

const PRELUDE = [
  'declare const p: Promise<void>;',
  'declare const target: object;',
];

module.exports = {
  rule: 'no-then-property',
  domain: 10,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => `${PRELUDE.join('\n')}\n${LINE[tag(s.shape)]}\n`,
};
