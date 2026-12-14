const { tag } = require('../../lib.cjs');

const FN = { Spawn: 'spawn', ExecFile: 'execFile', Exec: 'exec', Fork: 'fork' };
const CMD = {
  Bare: `'git'`,
  Absolute: `'/usr/bin/git'`,
  Relative: `'./bin/git'`,
  Variable: 'program',
};

module.exports = {
  pkg: 'eslint-plugin-node-security',
  rule: 'no-path-resolved-command',
  domain: 80, // 5 bindings x 4 functions x 4 commands
  traces: 300,
  key: (s) => `${tag(s.binding)}|${tag(s.fn)}|${tag(s.command)}`,
  config: () => undefined,
  code: (s) => {
    const f = FN[tag(s.fn)];
    const c = CMD[tag(s.command)];
    return {
      Named: `import { ${f} } from 'node:child_process';\n${f}(${c});`,
      Renamed: `import { ${f} as run } from 'node:child_process';\nrun(${c});`,
      Namespace: `import * as cp from 'node:child_process';\ncp.${f}(${c});`,
      RequireWhole: `const cp = require('child_process');\ncp.${f}(${c});`,
      Local: `const cp = { ${f}() {} };\ncp.${f}(${c});`,
    }[tag(s.binding)];
  },
  model: (s) => s.verdict,
};
