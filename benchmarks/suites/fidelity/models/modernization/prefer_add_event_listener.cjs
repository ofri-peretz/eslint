const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Assign: 'button.onclick = () => go();',
  Identifier: 'window.onload = init;',
  Clear: 'el.onclick = null;',
  OnError: 'window.onerror = handler;',
  Unknown: 'el.onfoo = fn;',
  Listener: 'el.addEventListener("click", fn);',
};

module.exports = {
  rule: 'prefer-add-event-listener',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
