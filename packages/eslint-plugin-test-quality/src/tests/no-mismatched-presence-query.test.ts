import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noMismatchedPresenceQuery } from '../rules/no-mismatched-presence-query';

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

ruleTester.run('no-mismatched-presence-query', noMismatchedPresenceQuery, {
  valid: [
    {
      name: 'getBy asserts presence',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.getByText('a')).toBeInTheDocument();",
    },
    {
      name: 'queryBy asserts absence',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.queryByText('a')).not.toBeInTheDocument();",
    },
    {
      name: 'inside waitFor the query is polled',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nawait waitFor(() => expect(screen.queryByText('a')).toBeInTheDocument());",
    },
    {
      name: 'another matcher',
      code: "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.queryByRole('a')).toBeVisible();",
    },
    {
      name: 'an index on a single query',
      code: "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.queryByRole('a')[0]).toBeTruthy();",
    },
    {
      name: 'inside waitFor',
      code: "import { screen, waitFor } from '@testing-library/react';\nwaitFor(() => expect(screen.getByRole('x')).not.toBeInTheDocument());",
    },
    {
      name: 'a computed matcher',
      code: 'expect(1)[m]();',
    },
    {
      name: 'poll and element expectations',
      code: 'expect.poll(f).toBeVisible(); expect.element(x).toBeVisible();',
    },
    {
      name: 'getBy absence inside waitFor',
      code: "import { screen, waitFor } from '@testing-library/react';\nwaitFor(() => { expect(screen.getByRole('x')).not.toBeVisible(); expect(screen.queryByRole('x')).toBeNull(); expect(screen.getByRole('x')).toBeNull(); });",
    },
    {
      name: 'a query that is not on screen',
      code: "expect(view.getByRole('x')).toBeNull();",
    },
  ],
  invalid: [
    {
      name: 'queryBy used for presence loses the DOM dump',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.queryByText('a')).toBeInTheDocument();",
      errors: [{ messageId: 'presence' }],
      output:
        "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.getByText('a')).toBeInTheDocument();",
    },
    {
      name: 'getBy used for absence throws first',
      code: "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.getByText('a')).toBeNull();",
      errors: [{ messageId: 'absence' }],
      output:
        "import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.queryByText('a')).toBeNull();",
    },
    {
      name: 'the length of all matches',
      code: "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.queryAllByRole('a').length).toBeTruthy();",
      errors: [{ messageId: 'presence' }],
      output:
        "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.getAllByRole('a').length).toBeTruthy();",
    },
    {
      name: 'an indexed match',
      code: "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.queryAllByRole('a')[0]).toBeInTheDocument();",
      errors: [{ messageId: 'presence' }],
      output:
        "import { screen, waitForElementToBeRemoved } from '@testing-library/react';\nexpect(screen.getAllByRole('a')[0]).toBeInTheDocument();",
    },
  ],
});
