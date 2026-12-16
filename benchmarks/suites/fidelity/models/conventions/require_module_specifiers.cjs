const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  EmptyImport: "import {} from 'x';",
  DefaultEmpty: "import a, {} from 'x';",
  EmptyExport: "export {} from 'x';",
  SideEffect: "import 'x';",
  Named: "import { a } from 'x';",
  Marker: 'export {};',
};

module.exports = {
  rule: 'require-module-specifiers',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
