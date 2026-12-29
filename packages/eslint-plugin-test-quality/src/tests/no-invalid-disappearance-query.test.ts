import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noInvalidDisappearanceQuery } from '../rules/no-invalid-disappearance-query';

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

ruleTester.run('no-invalid-disappearance-query', noInvalidDisappearanceQuery, {
  valid: [
    {
      name: 'queryBy returns null once the element is gone',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nawait waitForElementToBeRemoved(() => screen.queryByText('a'));",
    },
    {
      name: 'an element held before the wait is fine',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nawait waitForElementToBeRemoved(screen.getByText('a'));",
    },
    {
      name: 'a computed member of the namespace',
      code: "import * as dtl from '@testing-library/react';\ndtl[wait](() => screen.getByText('a'));",
    },
    {
      name: 'a member of something that is not a name',
      code: "import * as dtl from '@testing-library/react';\na.b.waitForElementToBeRemoved(() => screen.getByText('a'));",
    },
    {
      name: 'a helper of the same name on a local object',
      code: "const dtl = make();\ndtl.waitForElementToBeRemoved(() => screen.getByText('a'));",
    },
    {
      name: 'a named import used as a member',
      code: "import { x } from '@testing-library/react';\nx.waitForElementToBeRemoved(() => screen.getByText('a'));",
    },
  ],
  invalid: [
    {
      name: 'getBy inside the callback throws its own error',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nawait waitForElementToBeRemoved(() => screen.getByText('a'));",
      errors: [{ messageId: 'throwing' }],
      output:
        "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nawait waitForElementToBeRemoved(() => screen.queryByText('a'));",
    },
    {
      name: 'findBy returns a promise',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nawait waitForElementToBeRemoved(screen.findByText('a'));",
      errors: [{ messageId: 'promise' }],
      output: null,
    },
    {
      name: 'a namespace import of waitForElementToBeRemoved',
      code: "import * as dtl from '@testing-library/react';\nit('a', async () => { await dtl.waitForElementToBeRemoved(() => dtl.screen.getByText('a')); });",
      errors: [{ messageId: 'throwing' }],
      output:
        "import * as dtl from '@testing-library/react';\nit('a', async () => { await dtl.waitForElementToBeRemoved(() => dtl.screen.queryByText('a')); });",
    },
    {
      name: 'a block that returns the query',
      code: "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nwaitForElementToBeRemoved(() => { return screen.getByRole('a'); });",
      errors: [{ messageId: 'throwing' }],
      output:
        "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nwaitForElementToBeRemoved(() => { return screen.queryByRole('a'); });",
    },
  ],
});
