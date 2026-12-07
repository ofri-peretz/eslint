/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The optional `recheck` oracle is veto-only: a definite `safe` retracts the
 * start-position finding, as it does every other.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll, beforeAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import {
  __setOracleForTests,
  resetOracleForTests,
} from '../../utils/redos-oracle';
import { noRedosVulnerableRegex } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

beforeAll(() =>
  __setOracleForTests({
    checkSync: () => ({ status: 'safe' }),
  } as never),
);
afterAll(() => resetOracleForTests());

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'start-position retry, oracle says safe',
  noRedosVulnerableRegex,
  {
    valid: [
      {
        name: 'a definite safe verdict retracts',
        code: 'const r = /\\/+$/;',
        options: [{ reportStartRetry: true }],
      },
    ],
    invalid: [],
  },
);
