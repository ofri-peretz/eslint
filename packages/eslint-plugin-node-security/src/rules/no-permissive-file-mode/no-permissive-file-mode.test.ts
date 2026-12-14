/**
 * Tests for no-permissive-file-mode (CWE-732)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noPermissiveFileMode } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-permissive-file-mode', () => {
  ruleTester.run('no-permissive-file-mode', noPermissiveFileMode, {
    valid: [
      {
        name: 'owner-only file mode',
        code: "import fs from 'fs'; fs.chmodSync('/srv/key', 0o600);",
      },
      {
        name: 'owner-only directory mode',
        code: "import fs from 'fs'; fs.mkdirSync('/srv/data', { mode: 0o700 });",
      },
      {
        name: 'world-readable but not writable is the umask default, not a finding',
        code: "import fs from 'fs'; fs.chmodSync('/srv/index.html', 0o644); fs.mkdirSync('/srv/pub', 0o755);",
      },
      {
        name: 'a mode the rule cannot read is silence',
        code: "import fs from 'fs'; fs.chmodSync('/srv/key', mode);",
      },
      {
        name: 'a spread can replace the literal mode',
        code: "import fs from 'fs'; fs.writeFileSync('/srv/a', data, { mode: 0o666, ...opts });",
      },
      {
        name: 'writeFile with an encoding string has no mode',
        code: "import fs from 'fs'; fs.writeFileSync('/srv/a', data, 'utf8');",
      },
      {
        name: 'a call with no mode argument',
        code: "import fs from 'fs'; fs.chmodSync('/srv/a'); fs.mkdirSync('/srv/a'); fs.writeFileSync('/srv/a', data);",
      },
      {
        name: 'a non-octal string is not a mode',
        code: "import fs from 'fs'; fs.chmodSync('/srv/a', 'u+w'); fs.chmodSync('/srv/a', -1); fs.chmodSync('/srv/a', 1.5);",
      },
      {
        name: 'a local object that merely shares the name is not fs',
        code: "const fs = { chmodSync() {} }; fs.chmodSync('/srv/a', 0o777);",
      },
      {
        name: 'another fs function has no mode to read',
        code: "import fs from 'fs'; fs.readFileSync('/srv/a', 0o777);",
      },
      {
        name: 'an options object that is not a literal is silence',
        code: "import fs from 'fs'; fs.mkdirSync('/srv/a', opts);",
      },
      {
        name: 'a mode of an unrelated module call',
        code: "import other from 'other'; other.chmodSync('/srv/a', 0o777);",
      },
    ],
    invalid: [
      {
        name: 'a spread before the key does not hide it',
        code: "import fs from 'fs'; fs.writeFileSync('/srv/a', data, { ...opts, mode: 0o666 });",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'chmodSync 0o777',
        code: "import fs from 'fs'; fs.chmodSync('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'group-writable only',
        code: "import fs from 'fs'; fs.chmodSync('/srv/a', 0o664);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'decimal literal 438 is 0o666',
        code: "import fs from 'fs'; fs.chmodSync('/srv/a', 438);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'octal string mode',
        code: "import fs from 'fs'; fs.chmodSync('/srv/a', '777');",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'a const-held mode',
        code: "import fs from 'fs'; const MODE = 0o777; fs.chmodSync('/srv/a', MODE);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'mkdirSync with a bare mode argument',
        code: "import fs from 'fs'; fs.mkdirSync('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'mkdirSync with an options object',
        code: "import fs from 'fs'; fs.mkdirSync('/srv/a', { recursive: true, mode: 0o777 });",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'an options object held in a const',
        code: "import fs from 'fs'; const opts = { mode: 0o666 }; fs.writeFileSync('/srv/a', data, opts);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'writeFileSync mode option',
        code: "import fs from 'fs'; fs.writeFileSync('/srv/a', data, { mode: 0o666 });",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'appendFile mode option',
        code: "import fs from 'fs'; fs.appendFile('/srv/a', data, { mode: 0o666 }, cb);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'createWriteStream mode option',
        code: "import fs from 'fs'; fs.createWriteStream('/srv/a', { mode: 0o666 });",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'openSync mode argument',
        code: "import fs from 'fs'; fs.openSync('/srv/a', 'w', 0o666);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'named import',
        code: "import { chmodSync } from 'fs'; chmodSync('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'renamed import',
        code: "import { chmodSync as lock } from 'node:fs'; lock('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'namespace import with a node: specifier',
        code: "import * as fs from 'node:fs'; fs.chmodSync('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'required whole module',
        code: "const fs = require('fs'); fs.chmodSync('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'destructured require',
        code: "const { chmod } = require('node:fs'); chmod('/srv/a', 0o777, cb);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'bracket access',
        code: "import fs from 'fs'; fs['chmodSync']('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'fs.promises',
        code: "import fs from 'fs'; await fs.promises.chmod('/srv/a', 0o777);",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'fs/promises',
        code: "import { mkdir } from 'node:fs/promises'; await mkdir('/srv/a', { mode: 0o777 });",
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'default import of fs/promises',
        code: "import fsp from 'fs/promises'; await fsp.writeFile('/srv/a', d, { mode: 0o666 });",
        errors: [{ messageId: 'permissiveMode' }],
      },
    ],
  });
});
