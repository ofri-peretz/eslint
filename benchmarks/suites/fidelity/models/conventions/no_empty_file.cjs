const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Blank: '',
  LineOnly: '// moved to ./format.ts',
  BlockOnly: '/* placeholder */',
  UseStrict: "'use strict';",
  EmptyStatement: ';',
  Mixed: "'use strict';\n// nothing here\n;",
  ExportEmpty: 'export {};',
  Statement: 'console.log(1);',
  Import: "import './setup';",
};

module.exports = {
  rule: 'no-empty-file',
  domain: 9 * 2,
  traces: 300,
  key: keyOf('content', 'padding'),
  code: (s) => {
    const body = BODY[tag(s.content)];
    return tag(s.padding) === 'Padded' ? `\n\n${body}\n\n` : body;
  },
};
