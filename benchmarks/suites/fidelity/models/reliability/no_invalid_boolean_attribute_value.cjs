const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  FalseString:
    "document.createElement('input').setAttribute('disabled', 'false');",
  Bracket:
    "document.createElement('input')['setAttribute']('disabled', 'false');",
  Empty: "document.createElement('input').setAttribute('disabled', '');",
  OtherElement:
    "document.createElement('div').setAttribute('disabled', 'false');",
  Unknown: "export const f = (el) => el.setAttribute('disabled', 'false');",
};

module.exports = {
  rule: 'no-invalid-boolean-attribute-value',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
