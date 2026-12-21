/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noHardcodedCredentials } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

const PHRASE = 'test test test test test test test test test test test junk';

describe('no-hardcoded-credentials: a seed phrase in the source', () => {
  ruleTester.run('mnemonic importers', noHardcodedCredentials, {
    valid: [
      {
        name: 'a phrase read from the environment',
        code: `import { Wallet } from 'ethers'; Wallet.fromPhrase(process.env.WALLET_MNEMONIC);`,
      },
      {
        name: 'an interpolated template has no committed value',
        code: 'import { Wallet } from "ethers"; Wallet.fromPhrase(`${a} ${b}`);',
      },
      {
        name: 'the same method name on an unrelated module is not a wallet',
        code: `import { fromPhrase } from './local'; fromPhrase('${PHRASE}');`,
      },
      {
        name: 'a method named fromPhrase on a local object is not a wallet',
        code: `const w = { fromPhrase(x) { return x; } }; w.fromPhrase('${PHRASE}');`,
      },
      {
        name: 'a wallet module call with an unrelated method',
        code: `import { Wallet } from 'ethers'; Wallet.createRandom('${PHRASE}');`,
      },
      {
        name: 'an empty phrase commits no secret',
        code: `import { Wallet } from 'ethers'; Wallet.fromPhrase('');`,
      },
      {
        name: 'an importer called with no phrase at all',
        code: `import { Wallet } from 'ethers'; Wallet.fromPhrase();`,
      },
      {
        name: 'the module itself called is not an importer',
        code: `import ethers from 'ethers'; ethers('${PHRASE}');`,
      },
      {
        name: 'test files may commit throwaway phrases',
        filename: 'wallet.test.ts',
        code: `import { Wallet } from 'ethers'; Wallet.fromPhrase('${PHRASE}');`,
      },
    ],
    invalid: [
      {
        name: 'ethers Wallet.fromPhrase with a literal phrase',
        code: `import { Wallet } from 'ethers'; Wallet.fromPhrase('${PHRASE}');`,
        errors: [{ messageId: 'useEnvironmentVariable' }],
      },
      {
        name: 'a namespace import of ethers',
        code: `import * as ethers from 'ethers'; ethers.HDNodeWallet.fromPhrase('${PHRASE}');`,
        errors: [{ messageId: 'useEnvironmentVariable' }],
      },
      {
        name: 'viem mnemonicToAccount with a template literal',
        code: `import { mnemonicToAccount } from 'viem/accounts'; mnemonicToAccount(\`${PHRASE}\`);`,
        errors: [{ messageId: 'useEnvironmentVariable' }],
      },
      {
        name: 'require()d ethers',
        code: `const { Wallet } = require('ethers'); Wallet.fromMnemonic('${PHRASE}');`,
        errors: [{ messageId: 'useEnvironmentVariable' }],
      },
    ],
  });
});
