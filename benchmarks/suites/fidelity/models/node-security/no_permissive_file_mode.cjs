const { tag } = require('../../lib.cjs');

const MODE = {
  Owner: '0o600',
  Read: '0o644',
  Exec: '0o755',
  GroupW: '0o664',
  OtherW: '0o606',
  All: '0o777',
};
const CALL = {
  Chmod: ['chmodSync', (m) => `'/srv/a', ${m}`],
  Mkdir: ['mkdirSync', (m) => `'/srv/a', { mode: ${m} }`],
  WriteFile: ['writeFileSync', (m) => `'/srv/a', data, { mode: ${m} }`],
  Open: ['openSync', (m) => `'/srv/a', 'w', ${m}`],
};

module.exports = {
  pkg: 'eslint-plugin-node-security',
  rule: 'no-permissive-file-mode',
  domain: 120, // 5 bindings x 4 functions x 6 modes
  traces: 900,
  key: (s) => `${tag(s.binding)}|${tag(s.fn)}|${tag(s.mode)}`,
  config: () => undefined,
  code: (s) => {
    const [f, args] = CALL[tag(s.fn)];
    const a = args(MODE[tag(s.mode)]);
    return {
      Named: `import { ${f} } from 'node:fs';\n${f}(${a});`,
      Renamed: `import { ${f} as run } from 'node:fs';\nrun(${a});`,
      Namespace: `import * as fs from 'node:fs';\nfs.${f}(${a});`,
      RequireWhole: `const fs = require('fs');\nfs.${f}(${a});`,
      Local: `const fs = { ${f}() {} };\nfs.${f}(${a});`,
    }[tag(s.binding)];
  },
  model: (s) => s.verdict,
};
