/**
 * no-shell-injection and detect-child-process: `promisify(exec)` is still exec.
 *
 * It is the usual way to run a command with `await`, and both rules followed
 * only names bound directly to child_process, so a request value in the command
 * went unreported. The binding decides, not the name `execAsync`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noShellInjection } from './index';
import { detectChildProcess } from '../detect-child-process';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const IMPORTS =
  "import { exec, execFile } from 'node:child_process';\nimport { promisify } from 'node:util';\n";
const BUILT = 'async (req) => { await run(`ls ${req.query.dir}`); };';
const WHOLE = 'async (req) => { await run(req.query.cmd); };';

const FORMS = [
  {
    name: 'promisify(exec)',
    setup: `${IMPORTS}const run = promisify(exec);\n`,
  },
  {
    name: "util.promisify(require('child_process').exec)",
    setup:
      "const util = require('util');\nconst run = util.promisify(require('child_process').exec);\n",
  },
  {
    name: 'util.promisify(cp.exec)',
    setup:
      "const util = require('node:util');\nconst cp = require('node:child_process');\nconst run = util.promisify(cp.exec);\n",
  },
  {
    name: 'a promisified exec behind a type assertion',
    setup: `${IMPORTS}const run = promisify(exec) as Run;\n`,
  },
  {
    name: 'a promisified exec called where another exec is in scope',
    setup: `${IMPORTS}const run = promisify(exec);\nconst wrap = (exec) => `,
  },
];

const SAFE = [
  {
    name: 'a constant command',
    code: `${IMPORTS}const run = promisify(exec);\nrun('git status');`,
  },
  {
    name: 'promisify(execFile) with an argument array',
    code: `${IMPORTS}const run = promisify(execFile);\nasync (req) => { await run('ls', [\`\${req.query.dir}\`]); };`,
  },
  {
    name: 'a promisified function that is not from child_process',
    code: `import { promisify } from 'node:util';\nimport { exec } from './db';\nconst execAsync = promisify(exec);\nasync (req) => { await execAsync(\`\${req.query.dir}\`); };`,
  },
  {
    name: 'a promisify that is not from util',
    code: `import { exec } from 'node:child_process';\nimport { promisify } from './dry-run';\nconst run = promisify(exec);\n${BUILT}`,
  },
  {
    name: 'promisify called with nothing',
    code: `${IMPORTS}const run = promisify();\n${BUILT}`,
  },
  {
    name: 'a let that may hold something else by the time it runs',
    code: `${IMPORTS}let run = promisify(exec);\nrun = dryRun;\n${BUILT}`,
  },
];

ruleTester.run('no-shell-injection: promisified exec', noShellInjection, {
  valid: SAFE,
  invalid: [
    ...FORMS.map((form) => ({
      name: form.name,
      code: form.setup + BUILT,
      errors: [{ messageId: 'shellInjection' as const }],
    })),
    {
      name: 'promisify(exec) called in place',
      code: `${IMPORTS}async (req) => { await promisify(exec)('ls ' + req.query.dir); };`,
      errors: [{ messageId: 'shellInjection' as const }],
    },
    {
      name: 'promisify(execFile) that asks for a shell',
      code: `${IMPORTS}const run = promisify(execFile);\nasync (req) => { await run(\`ls \${req.query.dir}\`, { shell: true }); };`,
      errors: [{ messageId: 'shellInjection' as const }],
    },
  ],
});

ruleTester.run('detect-child-process: promisified exec', detectChildProcess, {
  valid: SAFE,
  invalid: [
    ...FORMS.map((form) => ({
      name: form.name,
      code: form.setup + WHOLE,
      errors: [{ messageId: 'childProcessCommandInjection' as const }],
    })),
    {
      name: 'promisify(exec) called in place',
      code: `${IMPORTS}async (req) => { await promisify(exec)(req.query.cmd); };`,
      errors: [{ messageId: 'childProcessCommandInjection' as const }],
    },
  ],
});
