/**
 * Tests for no-hardcoded-tmp-path (CWE-377 / CWE-379)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noHardcodedTmpPath } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-hardcoded-tmp-path', () => {
  ruleTester.run('no-hardcoded-tmp-path', noHardcodedTmpPath, {
    valid: [
      {
        name: 'a path outside the shared directories',
        code: "import fs from 'fs'; fs.writeFileSync('/var/app/out.log', data);",
      },
      {
        name: 'a segment boundary: /tmpfs and /var/tmpdir are other names',
        code: "import fs from 'fs'; fs.writeFileSync('/tmpfs/a', d); fs.mkdirSync('/var/tmpdir');",
      },
      {
        name: 'mkdtemp is the fix, not the problem',
        code: "import fs from 'fs'; fs.mkdtempSync('/tmp/app-');",
      },
      {
        name: 'a path from os.tmpdir() is not a literal',
        code: "import fs from 'fs'; import os from 'os'; fs.writeFileSync(os.tmpdir() + '/a', d);",
      },
      {
        name: 'an unresolved path is silence',
        code: "import fs from 'fs'; fs.writeFileSync(file, data);",
      },
      {
        name: 'reading is not creating',
        code: "import fs from 'fs'; fs.readFileSync('/tmp/a');",
      },
      {
        name: 'no arguments',
        code: "import fs from 'fs'; fs.writeFileSync();",
      },
      {
        name: 'a local fs that is not the module',
        code: "const fs = { writeFileSync() {} }; fs.writeFileSync('/tmp/a', d);",
      },
    ],
    invalid: [
      {
        name: 'writeFileSync under /tmp',
        code: "import fs from 'fs'; fs.writeFileSync('/tmp/report.csv', data);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: '/tmp itself',
        code: "import fs from 'fs'; fs.mkdirSync('/tmp');",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: '/var/tmp',
        code: "import fs from 'fs'; fs.createWriteStream('/var/tmp/app.log');",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: '/dev/shm',
        code: "import fs from 'fs'; fs.openSync('/dev/shm/lock', 'w');",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'appendFile and open and mkdir',
        code: "import fs from 'fs'; fs.appendFile('/tmp/a', d, cb); fs.open('/tmp/b', 'w', cb); fs.mkdir('/tmp/c', cb);",
        errors: [
          { messageId: 'hardcodedTmpPath' },
          { messageId: 'hardcodedTmpPath' },
          { messageId: 'hardcodedTmpPath' },
        ],
      },
      {
        name: 'a template literal with no interpolation',
        code: 'import fs from "fs"; fs.writeFileSync(`/tmp/a.json`, d);',
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'a const-held path',
        code: "import fs from 'fs'; const OUT = '/tmp/out.json'; fs.writeFileSync(OUT, d);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'named import',
        code: "import { writeFileSync } from 'fs'; writeFileSync('/tmp/a', d);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'renamed import with a node: specifier',
        code: "import { writeFile as save } from 'node:fs'; save('/tmp/a', d, cb);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'namespace import',
        code: "import * as fs from 'node:fs'; fs.writeFileSync('/tmp/a', d);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'required whole module',
        code: "const fs = require('fs'); fs.writeFileSync('/tmp/a', d);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'destructured require',
        code: "const { writeFile } = require('node:fs'); writeFile('/tmp/a', d, cb);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'bracket access',
        code: "import fs from 'fs'; fs['writeFileSync']('/tmp/a', d);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'fs.promises',
        code: "import fs from 'fs'; await fs.promises.writeFile('/tmp/a', d);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
      {
        name: 'fs/promises',
        code: "import { mkdir } from 'node:fs/promises'; await mkdir('/tmp/app');",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
    ],
  });
});
