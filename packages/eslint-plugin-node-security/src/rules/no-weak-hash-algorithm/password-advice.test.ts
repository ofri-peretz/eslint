/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * no-weak-hash-algorithm — the advice for a hashed PASSWORD.
 *
 * SHA-256 is the right replacement for a signature or a token and the wrong one
 * for a password: it is fast, so a stolen table is guessed offline. The finding
 * used to recommend it, and went silent once the reader followed the advice.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll, expect } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noWeakHashAlgorithm } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const password = [{ messageId: 'weakPasswordHash' as const, suggestions: [] }];

const general = (code: string) => [
  {
    messageId: 'weakHashAlgorithm' as const,
    suggestions: (
      [
        ['useSha256', 'sha256'],
        ['useSha512', 'sha512'],
        ['useSha3', 'sha3-256'],
      ] as const
    ).map(([messageId, strong]) => ({
      messageId,
      output: code.replace(`'md5'`, `"${strong}"`),
    })),
  },
];

const TOKEN = `const d = crypto.createHash('md5').update(token).digest('hex');`;
const RESET_TOKEN = `const passwordResetToken = crypto.createHash('md5').update(seed).digest('hex');`;
const RESET_INPUT = `const d = crypto.createHash('md5').update(passwordResetToken).digest('hex');`;

describe('password advice', () => {
  ruleTester.run('a password is not told to use SHA-256', noWeakHashAlgorithm, {
    valid: [],
    invalid: [
      {
        name: 'the hashed value is a request password',
        code: `const d = crypto.createHash('md5').update(req.body.password).digest('hex');`,
        errors: password,
      },
      {
        name: 'the hashed value is spelled passwd',
        code: `const d = crypto.createHash('sha1').update(user.passwd).digest('hex');`,
        errors: password,
      },
      {
        name: 'the digest is stored as a password hash',
        code: `const passwordHash = crypto.createHash('md5').update(data).digest('hex');`,
        errors: password,
      },
      {
        name: 'the digest is compared with a stored password',
        code: `if (user.password === createHash('md5').update(input).digest('hex')) login();`,
        errors: password,
      },
      {
        name: 'the function hashes passwords',
        code: `function hashPassword(value) { return createHash('md5').update(value).digest('hex'); }`,
        errors: password,
      },
      {
        name: 'a bare helper hashes a password',
        code: `md5(password);`,
        errors: password,
      },
      {
        name: 'a token hash keeps the general advice',
        code: TOKEN,
        errors: general(TOKEN),
      },
      {
        name: 'a password reset token is a token, not a password',
        code: RESET_TOKEN,
        errors: general(RESET_TOKEN),
      },
      {
        name: 'hashing a password reset token is hashing a token',
        code: RESET_INPUT,
        errors: general(RESET_INPUT),
      },
    ],
  });

  it('names a slow salted hash and never a fast one', () => {
    const text = (noWeakHashAlgorithm.meta.messages as Record<string, string>)[
      'weakPasswordHash'
    ];
    expect(text).toContain('crypto.scrypt');
    expect(text).toContain('salt');
    expect(text).toContain('crypto.timingSafeEqual');
    expect(text).not.toContain('createHash("sha');
  });
});
