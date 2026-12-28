const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: "el.getAttribute('data-a');",
  Bad1: "el.setAttribute('data-a', v);",
  Bad2: "el.removeAttribute('data-a');",
  Bad3: "el.hasAttribute('data-a');",
  Ok0: 'el.dataset.a;',
  Ok1: "el.getAttribute('id');",
  Ok2: 'el.getAttribute(name);',
  Ok3: "getAttribute('data-a');",
};

module.exports = {
  rule: 'dom-node-dataset',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
