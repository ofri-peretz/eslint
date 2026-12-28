const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Empty: "export const f = (el) => el.classList.add('');",
  Space: "export const f = (el) => el.classList.add('a b');",
  Bracket: "export const f = (el) => el['classList']['add']('');",
  Valid: "export const f = (el) => el.classList.add('a', 'b');",
  OtherSet: "export const f = (set) => set.add('');",
};

module.exports = {
  rule: 'no-invalid-dom-token',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
