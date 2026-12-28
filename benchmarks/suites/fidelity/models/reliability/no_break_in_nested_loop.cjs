const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Inner:
    'for (const a of xs) {\n  for (const b of a) {\n    if (b) break;\n  }\n}',
  Single: 'for (const a of xs) {\n  if (a) break;\n}',
  Return:
    'export function f(xs) {\n  for (const a of xs) {\n    for (const b of a) {\n      if (b) return b;\n    }\n  }\n}',
  InnerFunction:
    'for (const a of xs) {\n  const g = () => {\n    for (const b of a) {\n      if (b) break;\n    }\n  };\n  g();\n}',
};

module.exports = {
  rule: 'no-break-in-nested-loop',
  domain: 4,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
