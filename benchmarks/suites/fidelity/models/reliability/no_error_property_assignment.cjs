const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Message: 'const e = new Error();\ne.name = "x";\nthrow e;',
  Bracket: 'const e = new Error();\ne["name"] = "x";\nthrow e;',
  Custom: 'const e = new Error("x");\ne.code = 1;\nthrow e;',
  Plain: 'const e = {};\ne.name = "x";\nexport { e };',
  Caught: 'try {\n  run();\n} catch (e) {\n  e.name = "x";\n}',
};

module.exports = {
  rule: 'no-error-property-assignment',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
