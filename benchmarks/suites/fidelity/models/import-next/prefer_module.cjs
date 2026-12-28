const { tag } = require('../../lib.cjs');

const USE = {
  Strict: "'use strict';",
  InnerStrict: "function f() { 'use strict'; }",
  TopReturn: 'return;',
  FnReturn: 'function f() { return 1; }',
  ArrowReturn: 'const f = () => { return 1; };',
  MethodReturn: 'class A { m() { return 1; } }',
  Require: "const fs = require('fs');",
  ModuleExports: 'module.exports = 1;',
  Exports: 'exports.a = 1;',
  Filename: 'const a = __filename;',
  Dirname: 'const a = __dirname;',
  TypeofModule: "const a = typeof module === 'object';",
  OwnRequire:
    "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); require('fs');",
  ImportMeta: 'const a = import.meta.dirname;',
  ObjectKey: 'const a = { require: 1, module: 2 }; a.exports = 3;',
};
module.exports = {
  rule: 'prefer-module',
  domain: 150, // 15 x 5 x 2
  traces: 1200,
  filename: (s) => `src/app.${tag(s.ext).toLowerCase()}`,
  key: (s) =>
    ['use', 'ext', 'globals'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) =>
    (tag(s.globals) === 'Declared'
      ? '/* global require, module, exports, __filename, __dirname */\n'
      : '') +
    USE[tag(s.use)] +
    '\n',
};
