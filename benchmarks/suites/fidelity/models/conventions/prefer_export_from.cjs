const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Named: "import { a } from 'x'; export { a };",
  Default: "import a from 'x'; export default a;",
  Namespace: "import * as n from 'x'; export { n };",
  Local: 'const a = 1; export { a };',
  Already: "export { a } from 'x';",
  TypeOnly: "import type { A } from 'x'; export type { A };",
};

module.exports = {
  rule: 'prefer-export-from',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
