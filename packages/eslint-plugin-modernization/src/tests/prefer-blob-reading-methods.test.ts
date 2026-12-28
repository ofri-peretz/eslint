import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferBlobReadingMethods } from '../rules/prefer-blob-reading-methods';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2025,
    sourceType: 'module',
  },
});

ruleTester.run('prefer-blob-reading-methods', preferBlobReadingMethods, {
  valid: [
    { name: 'blob.text already', code: 'const t = await blob.text();' },
    {
      name: 'readAsDataURL has no Blob equivalent',
      code: 'reader.readAsDataURL(blob);',
    },
    {
      name: 'readAsText with an encoding',
      code: 'reader.readAsText(blob, "utf-8");',
    },
    { name: 'readAsText with no argument', code: 'reader.readAsText();' },
    {
      name: 'readAsArrayBuffer with two arguments',
      code: 'reader.readAsArrayBuffer(blob, 1);',
    },
    { name: 'spread argument', code: 'reader.readAsText(...args);' },
    { name: 'optional member', code: 'reader?.readAsText(blob);' },
    { name: 'optional call', code: 'reader.readAsText?.(blob);' },
    { name: 'computed member', code: 'reader[method](blob);' },
    { name: 'a bare function call', code: 'readAsText(blob);' },
    {
      name: 'Response helper',
      code: 'const t = await new Response(blob).text();',
    },
    { name: 'readAsBinaryString', code: 'reader.readAsBinaryString(blob);' },
  ],
  invalid: [
    {
      name: 'string subscript',
      code: 'reader["readAsText"](blob);',
      errors: [{ messageId: 'preferBlobMethod' }],
    },
    {
      name: 'readAsText',
      code: 'reader.readAsText(blob);',
      errors: [{ messageId: 'preferBlobMethod' }],
    },
    {
      name: 'readAsArrayBuffer',
      code: 'reader.readAsArrayBuffer(file);',
      errors: [{ messageId: 'preferBlobMethod' }],
    },
    {
      name: 'on a new FileReader',
      code: 'new FileReader().readAsText(blob);',
      errors: [{ messageId: 'preferBlobMethod' }],
    },
    {
      name: 'member receiver',
      code: 'this.reader.readAsArrayBuffer(blob);',
      errors: [{ messageId: 'preferBlobMethod' }],
    },
  ],
});
