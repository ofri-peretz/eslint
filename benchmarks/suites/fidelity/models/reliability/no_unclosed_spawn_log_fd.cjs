const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const FS = {
  NamedNode: [
    "import { openSync, closeSync } from 'node:fs';",
    'openSync',
    'closeSync',
  ],
  Namespace: ["import * as fs from 'fs';", 'fs.openSync', 'fs.closeSync'],
  Require: ["const fs = require('fs');", 'fs.openSync', 'fs.closeSync'],
  NotFs: [
    "import { openSync, closeSync } from './fs-helpers';",
    'openSync',
    'closeSync',
  ],
};
const CP = {
  Spawn: ["import { spawn } from 'node:child_process';", 'spawn'],
  SpawnSync: ["import { spawnSync } from 'child_process';", 'spawnSync'],
  Fork: ["const { fork } = require('child_process');", 'fork'],
  NotCp: ["import { spawn } from './proc';", 'spawn'],
};

module.exports = {
  rule: 'no-unclosed-spawn-log-fd',
  domain: 4 * 4 * 3 * 4,
  traces: 2500,
  key: keyOf('fsImport', 'spawner', 'placement', 'after'),
  code: (s) => {
    const [fsLine, open, close] = FS[tag(s.fsImport)];
    const [cpLine, call] = CP[tag(s.spawner)];
    const p = tag(s.placement);
    const opts =
      p === 'Stdio'
        ? "{ stdio: ['ignore', fd, fd] }"
        : p === 'OtherKey'
          ? "{ stdio: 'ignore', argv0: String(fd) }"
          : "{ stdio: 'ignore' }";
    const after = {
      Nothing: [],
      Close: [`${close}(fd);`],
      Return: ['return fd;'],
      Inert: ["if (fd < 0) throw new Error('no log');"],
    }[tag(s.after)];
    return [
      fsLine,
      cpLine,
      'export function run(): unknown {',
      `  const fd = ${open}('out.log', 'a');`,
      `  ${call}('node', ['worker.js'], ${opts});`,
      ...after.map((l) => `  ${l}`),
      '  return undefined;',
      '}',
      '',
    ].join('\n');
  },
};
