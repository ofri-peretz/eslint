const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Unused: "import { a } from 'm';",
  Partial: "import { a, b } from 'm';\na();",
  Used: "import { a } from 'm';\na();",
  AsType: "import { A } from 'm';\nexport const x: A = 1;",
  JsDocLink: "import { a } from 'm';\n/** {@link a} */\nexport const x = 1;",
  React: "import React from 'react';",
  SideEffect: "import 'm';",
};

module.exports = {
  rule: 'unused-import',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
