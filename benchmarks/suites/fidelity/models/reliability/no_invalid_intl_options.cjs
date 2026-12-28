const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  BadStyle: "export const x = new Intl.NumberFormat('en', { style: 'money' });",
  NoCurrency:
    "export const x = new Intl.NumberFormat('en', { style: 'currency' });",
  Bracket:
    "export const x = new Intl['NumberFormat']('en', { style: 'currency' });",
  Valid:
    "export const x = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' });",
  Unknown: "export const f = (o) => new Intl.NumberFormat('en', o);",
};

module.exports = {
  rule: 'no-invalid-intl-options',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
