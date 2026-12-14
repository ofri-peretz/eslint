/**
 * no-hardcoded-tmp-path: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/node-security/no_hardcoded_tmp_path.qnt) found no divergence
 * over its full domain; these cases pin its contract: the binding is proven from
 * the module, never from the spelling of the local name.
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

describe('no-hardcoded-tmp-path fidelity', () => {
  ruleTester.run('module bindings', noHardcodedTmpPath, {
    valid: [
      {
        name: 'a local object with the same member names is not the Node module',
        code: `const fs = { writeFileSync() {} };
fs.writeFileSync('/tmp/out', data);`,
      },
    ],
    invalid: [
      {
        name: 'a renamed import is still the Node module',
        code: `import { writeFileSync as run } from 'node:fs';
run('/tmp/out', data);`,
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
    ],
  });
});
