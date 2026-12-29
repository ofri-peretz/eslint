import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noUiTestDebugCommand } from '../rules/no-ui-test-debug-command';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-ui-test-debug-command', noUiTestDebugCommand, {
  valid: [
    {
      name: 'ordinary commands are the test itself',
      code: "cy.get('a').click();",
    },
    {
      name: 'debug on an unrelated object is user code',
      code: "logger.debug('x');",
    },
    {
      name: 'a computed callee',
      code: '(a || b)();',
    },
    {
      name: 'a local view',
      code: 'const view = make; view.debug();',
    },
    {
      name: 'a plain debug function',
      code: 'debug();',
    },
    {
      name: 'a variable without a value',
      code: 'let view; view.debug();',
    },
    {
      name: 'an import alias',
      code: 'import d = NS.screen;\nd.debug();',
    },
    {
      name: 'a computed require',
      code: "const d = require('m')[k]; d.debug();",
    },
    {
      name: 'debug of a parameter',
      code: 'function f(view) { view.debug(); }',
    },
  ],
  invalid: [
    {
      name: 'cy.pause() stops an unattended run',
      code: 'cy.pause();',
      errors: [{ messageId: 'debugCommand' }],
      output: null,
    },
    {
      name: 'cy.debug() is a leftover from a local session',
      code: "cy.get('a').debug();",
      errors: [{ messageId: 'debugCommand' }],
      output: "cy.get('a');",
    },
    {
      name: 'page.pause() opens the inspector',
      code: "import { test } from '@playwright/test';\ntest('a', async ({ page }) => { await page.pause(); });",
      errors: [{ messageId: 'debugCommand' }],
      output:
        "import { test } from '@playwright/test';\ntest('a', async ({ page }) => { });",
    },
    {
      name: 'debug of a rendered view',
      code: "import { render, screen } from '@testing-library/react';\nit('a', () => { const view = render(x); view.debug(); });",
      errors: [{ messageId: 'debugCommand' }],
      output:
        "import { render, screen } from '@testing-library/react';\nit('a', () => { const view = render(x); view; });",
    },
    {
      name: 'a destructured debug',
      code: "import { render, screen } from '@testing-library/react';\nit('a', () => { const { debug } = render(x); debug(); });",
      errors: [{ messageId: 'debugCommand' }],
      output:
        "import { render, screen } from '@testing-library/react';\nit('a', () => { const { debug } = render(x); });",
    },
    {
      name: 'debug as an expression',
      code: "import { render, screen } from '@testing-library/react';\nconst f = () => screen.debug();",
      errors: [{ messageId: 'debugCommand' }],
      output: null,
    },
  ],
});
