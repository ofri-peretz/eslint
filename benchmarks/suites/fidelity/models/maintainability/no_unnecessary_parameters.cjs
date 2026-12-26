const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  SameString:
    "export {}; function f(v, l) { return v + l; } f(a, 'en'); f(b, 'en');",
  SameNumber: 'export {}; function f(v, n) { return v + n; } f(a, 2); f(b, 2);',
  Different:
    "export {}; function f(v, l) { return v + l; } f(a, 'en'); f(b, 'fr');",
  Exported: "export function f(v, l) { return v + l; } f(a, 'en'); f(b, 'en');",
  PassedAsValue:
    "export {}; function f(v, l) { return v + l; } f(a, 'en'); g(f);",
  Negative: 'export {}; function f(v, n) { return v + n; } f(a, -1); f(b, -1);',
};

module.exports = {
  rule: 'no-unnecessary-parameters',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
