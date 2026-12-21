const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  True: 'el.addEventListener("a", f, true);',
  False: 'el.addEventListener("a", f, false);',
  Options: 'el.addEventListener("a", f, { capture: true });',
  Variable: 'el.addEventListener("a", f, useCapture);',
  NoThird: 'el.addEventListener("a", f);',
  FourArgs: 'el.addEventListener("a", f, true, true);',
  Remove: 'el.removeEventListener("a", f, true);',
  Computed: 'el["addEventListener"]("a", f, true);',
};

module.exports = {
  rule: 'prefer-add-event-listener-options',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
