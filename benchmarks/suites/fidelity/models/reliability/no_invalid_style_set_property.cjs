const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Camel:
    "export const f = (el) => el.style.setProperty('backgroundColor', 'red');",
  Important:
    "export const f = (el) => el.style.setProperty('color', 'red !important');",
  Bracket:
    "export const f = (el) => el['style']['setProperty']('backgroundColor', 'red');",
  Kebab:
    "export const f = (el) => el.style.setProperty('background-color', 'red');",
  Variable:
    "export const f = (el) => el.style.setProperty('--myColor', 'red');",
  Store:
    "export const f = (store) => store.setProperty('backgroundColor', 'red');",
};

module.exports = {
  rule: 'no-invalid-style-set-property',
  domain: 6,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
