import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferBlobReadingMethods } from '../rules/prefer-blob-reading-methods';

RuleTester.afterAll = afterAll;
RuleTester.it = (text, callback) => it(text, callback, 120_000);
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      ecmaVersion: 2025,
      sourceType: 'module',
      tsconfigRootDir: path.resolve(__dirname, '../../'),
      projectService: {
        allowDefaultProject: ['src/*.ts'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});

ruleTester.run(
  'prefer-blob-reading-methods (type-aware)',
  preferBlobReadingMethods,
  {
    valid: [
      {
        name: 'a typed custom class',
        code: 'export {};\nclass Rd { readAsText(x: string) {} }\ndeclare const r: Rd;\nr.readAsText("a");',
        filename: 'src/typed-1.ts',
      },
    ],
    invalid: [
      {
        name: 'typed FileReader',
        code: 'export {};\ndeclare const r: FileReader;\nr.readAsText(new Blob());',
        filename: 'src/typed-2.ts',
        errors: [{ messageId: 'preferBlobMethod' }],
      },
      {
        name: 'untyped receiver is reported',
        code: 'export {};\ndeclare const r: any;\nr.readAsText(b);',
        filename: 'src/typed-3.ts',
        errors: [{ messageId: 'preferBlobMethod' }],
      },
      {
        name: 'typed FileReader subclass',
        code: 'export {};\nclass R extends FileReader {}\ndeclare const r: R;\nr.readAsText(new Blob());',
        filename: 'src/typed-4.ts',
        errors: [{ messageId: 'preferBlobMethod' }],
      },
    ],
  },
);
