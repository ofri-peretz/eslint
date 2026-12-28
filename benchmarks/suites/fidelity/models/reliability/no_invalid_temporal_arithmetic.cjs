const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Days: 'export const x = Temporal.Now.instant().add({ days: 1 });',
  Rounding:
    "export const x = Temporal.Now.instant().round({ smallestUnit: 'day' });",
  Bracket: "export const x = Temporal.Now['instant']()['add']({ days: 1 });",
  Hours: 'export const x = Temporal.Now.instant().add({ hours: 1 });',
  Unknown: 'export const f = (x) => x.add({ days: 1 });',
};

module.exports = {
  rule: 'no-invalid-temporal-arithmetic',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
