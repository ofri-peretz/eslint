/**
 * no-path-resolved-command: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/node-security/no_path_resolved_command.qnt) found no divergence
 * over its full domain; these cases pin its contract: the binding is proven from
 * the module, never from the spelling of the local name.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noPathResolvedCommand } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-path-resolved-command fidelity', () => {
  ruleTester.run('module bindings', noPathResolvedCommand, {
    valid: [
      {
        name: 'a local object with the same member names is not the Node module',
        code: `const cp = { spawn() {} };
cp.spawn('git');`,
      },
    ],
    invalid: [
      {
        name: 'a renamed import is still the Node module',
        code: `import { spawn as run } from 'node:child_process';
run('git');`,
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
    ],
  });
});
