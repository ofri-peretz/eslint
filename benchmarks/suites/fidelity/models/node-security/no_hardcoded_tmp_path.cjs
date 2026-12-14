const { tag } = require('../../lib.cjs');

const FN = {
  Write: ['writeFileSync', 'data'],
  Open: ['openSync', `'w'`],
  Mkdir: ['mkdirSync', null],
  Mkdtemp: ['mkdtempSync', null],
  Read: ['readFileSync', null],
};
const DIR = {
  Tmp: '/tmp',
  VarTmp: '/var/tmp',
  DevShm: '/dev/shm',
  App: '/var/app',
  Sibling: '/tmpfs',
};

module.exports = {
  pkg: 'eslint-plugin-node-security',
  rule: 'no-hardcoded-tmp-path',
  domain: 125, // 5 bindings x 5 functions x 5 directories
  traces: 400,
  key: (s) => `${tag(s.binding)}|${tag(s.fn)}|${tag(s.dir)}`,
  config: () => undefined,
  code: (s) => {
    const [f, extra] = FN[tag(s.fn)];
    const a = `'${DIR[tag(s.dir)]}/out'${extra ? `, ${extra}` : ''}`;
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
