import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferBigintLiterals } from '../rules/prefer-bigint-literals';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-bigint-literals', preferBigintLiterals, {
  valid: [
    { name: 'literal', code: 'const a = 123n;' },
    { name: 'variable argument', code: 'const a = BigInt(value);' },
    { name: 'negative number', code: 'const a = BigInt(-1);' },
    { name: 'fraction', code: 'const a = BigInt(1.5);' },
    { name: 'exponent', code: 'const a = BigInt(1e3);' },
    { name: 'unsafe integer', code: 'const a = BigInt(9007199254740993);' },
    { name: 'padded string', code: "const a = BigInt(' 1');" },
    { name: 'decimal string with sign', code: "const a = BigInt('-1');" },
    { name: 'no arguments', code: 'const a = BigInt();' },
    { name: 'member call', code: 'const a = x.BigInt(1);' },
    { name: 'boolean argument', code: 'const a = BigInt(true);' },
    { name: 'non-integer string', code: "const a = BigInt('abc');" },
    { name: 'two arguments', code: 'const a = BigInt(1, 2);' },
  ],
  invalid: [
    {
      name: 'number',
      code: 'const a = BigInt(123);',
      output: 'const a = 123n;',
      errors: [{ messageId: 'preferBigIntLiteral' }],
    },
    {
      name: 'zero',
      code: 'const a = BigInt(0);',
      output: 'const a = 0n;',
      errors: [{ messageId: 'preferBigIntLiteral' }],
    },
    {
      name: 'numeric string',
      code: "const a = BigInt('123');",
      output: 'const a = 123n;',
      errors: [{ messageId: 'preferBigIntLiteral' }],
    },
    {
      name: 'hex number',
      code: 'const a = BigInt(0xff);',
      output: 'const a = 0xffn;',
      errors: [{ messageId: 'preferBigIntLiteral' }],
    },
    {
      name: 'hex string',
      code: "const a = BigInt('0xff');",
      output: 'const a = 0xffn;',
      errors: [{ messageId: 'preferBigIntLiteral' }],
    },
    {
      name: 'separators',
      code: 'const a = BigInt(1_000);',
      output: 'const a = 1_000n;',
      errors: [{ messageId: 'preferBigIntLiteral' }],
    },
  ],
});
