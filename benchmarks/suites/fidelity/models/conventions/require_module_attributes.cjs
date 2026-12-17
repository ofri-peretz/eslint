const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  EmptyImport: "import a from 'x' with {};",
  EmptyExport: "export * from 'x' with {};",
  EmptyDynamic: "import('x', { with: {} });",
  Filled: "import a from 'x' with { type: 'json' };",
  NoClause: "import a from 'x';",
  PlainDynamic: "import('x');",
};

module.exports = {
  rule: 'require-module-attributes',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
