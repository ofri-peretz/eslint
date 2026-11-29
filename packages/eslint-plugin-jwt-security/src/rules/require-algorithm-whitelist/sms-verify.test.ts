/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * `grpcSdk.sms.verify(code, phone)` is an SMS OTP check, not JWT verification
 * (ConduitPlatform/Conduit `modules/authentication/src/utils/index.ts:170`).
 * A one-argument call is not a verify(token, key) call, and a receiver imported
 * from a non-JWT module is rejected by `receiverIsForeignImport`. A two-argument
 * call on a PARAMETER receiver is still checked, by design: an injected JWT
 * client is indistinguishable from it (see 'FP-2' in the main test file).
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { requireAlgorithmWhitelist } from './index';

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run(
  'require-algorithm-whitelist — sms.verify is not a JWT',
  requireAlgorithmWhitelist,
  {
    valid: [
      {
        name: 'a one-argument sms.verify(code) OTP check beside a JWT import',
        code: `import jwt from 'jsonwebtoken';\nexport const check = (grpcSdk, code) => grpcSdk.sms.verify(code);`,
      },
      {
        name: 'a one-argument verify(x) on an unrelated object beside a JWT import',
        code: `import jwt from 'jsonwebtoken';\nexport const check = (otp, x) => otp.verify(x);`,
      },
      {
        name: 'a two-argument sms.verify in a file that loads no JWT library',
        code: `export const check = (grpcSdk, code, phone) => grpcSdk.sms.verify(code, phone);`,
      },
      {
        name: 'a two-argument verify on a receiver imported from a non-JWT module',
        code: `import jwt from 'jsonwebtoken';\nimport sms from './sms';\nexport const check = (c, p) => sms.verify(c, p);`,
      },
    ],
    invalid: [
      {
        name: 'jwt.verify(token, key) with no algorithms still reports',
        code: `import jwt from 'jsonwebtoken';\nexport const check = (t, k) => jwt.verify(t, k);`,
        errors: [{ messageId: 'missingAlgorithmWhitelist' }],
      },
    ],
  },
);
