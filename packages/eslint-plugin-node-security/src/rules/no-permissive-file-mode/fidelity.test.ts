/**
 * no-permissive-file-mode: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/node-security/no_permissive_file_mode.qnt) found no divergence
 * over its full domain; these cases pin its contract: the binding is proven from
 * the module, never from the spelling of the local name.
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

describe('no-permissive-file-mode fidelity', () => {
  ruleTester.run('module bindings', noPermissiveFileMode, {
    valid: [
      {
        name: 'a local object with the same member names is not the Node module',
        code: `const fs = { chmodSync() {} };
fs.chmodSync('/srv/a', 0o777);`,
      },
    ],
    invalid: [
      {
        name: 'a renamed import is still the Node module',
        code: `import { chmodSync as run } from 'node:fs';
run('/srv/a', 0o777);`,
        errors: [{ messageId: 'permissiveMode' }],
      },
    ],
  });
});
