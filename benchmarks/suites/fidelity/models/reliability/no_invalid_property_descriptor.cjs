const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Mixed:
    'export const f = (o, k) => Object.defineProperty(o, k, { get() {}, value: 1 });',
  Getter: 'export const f = (o, k) => Object.defineProperty(o, k, { get: 1 });',
  Bracket: "export const f = (o, k) => Object['defineProperty'](o, k, 1);",
  Data: 'export const f = (o, k) => Object.defineProperty(o, k, { value: 1, writable: true });',
  Unknown: 'export const f = (o, k, d) => Object.defineProperty(o, k, d);',
};

module.exports = {
  rule: 'no-invalid-property-descriptor',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
