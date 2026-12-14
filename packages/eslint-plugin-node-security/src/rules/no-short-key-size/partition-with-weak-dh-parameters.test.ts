/**
 * Partition: no-short-key-size and no-weak-dh-parameters.
 *
 * Both share CWE-326 and visit calls, so one line could be reported twice. They
 * are split by the API: this rule reads the `modulusLength` of
 * `crypto.generateKeyPair`; the DH rule reads the prime of
 * `createDiffieHellman` and the curve of `createECDH`. Each
 * shape below is reported by exactly one of them.
 */
import parser from '@typescript-eslint/parser';
import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';
import { noShortKeySize } from './index';
import { noWeakDhParameters } from '../no-weak-dh-parameters';

function lint(code: string) {
  const linter = new Linter();
  return linter.verify(
    code,
    [
      {
        files: ['**/*.ts'],
        languageOptions: { parser, sourceType: 'module' },
        plugins: {
          ns: {
            rules: {
              'no-short-key-size': noShortKeySize,
              'no-weak-dh-parameters': noWeakDhParameters,
            },
          },
        },
        rules: {
          'ns/no-short-key-size': 'error',
          'ns/no-weak-dh-parameters': 'error',
        },
      },
    ] as never,
    { filename: 'src/app.ts' },
  );
}

const IMPORTS = `import crypto from 'node:crypto';
`;

const owner = (code: string) =>
  lint(IMPORTS + code).map((m) => `${m.ruleId}@${m.line}`);

describe('key-size and DH-parameter rules partition one shape to one rule', () => {
  it('a short RSA modulus belongs to the key-size rule alone', () => {
    expect(
      owner("crypto.generateKeyPairSync('rsa', { modulusLength: 1024 });"),
    ).toEqual(['ns/no-short-key-size@2']);
  });

  it('a short DH prime belongs to the DH rule alone', () => {
    expect(owner('crypto.createDiffieHellman(512);')).toEqual([
      'ns/no-weak-dh-parameters@2',
    ]);
  });

  it('a weak ECDH curve belongs to the DH rule alone', () => {
    expect(owner("crypto.createECDH('secp112r1');")).toEqual([
      'ns/no-weak-dh-parameters@2',
    ]);
  });
});
