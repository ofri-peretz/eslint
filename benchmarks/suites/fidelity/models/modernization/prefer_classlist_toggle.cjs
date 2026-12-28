const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  IfElse: 'if (on) el.classList.add("a"); else el.classList.remove("a");',
  IfElseReverse:
    'if (on) el.classList.remove("a"); else el.classList.add("a");',
  Ternary: 'on ? el.classList.add("a") : el.classList.remove("a");',
  DifferentClass:
    'if (on) el.classList.add("a"); else el.classList.remove("b");',
  NoElse: 'if (on) el.classList.add("a");',
  Toggle: 'el.classList.toggle("a", on);',
};

module.exports = {
  rule: 'prefer-classlist-toggle',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
