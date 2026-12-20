import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { consistentJsonFileRead } from '../../rules/conventions/consistent-json-file-read';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const FS = "import fs from 'node:fs';\n";

ruleTester.run('consistent-json-file-read', consistentJsonFileRead, {
  valid: [
    {
      name: 'sequence callee',
      code: `${FS}JSON.parse((0, fs.readFileSync)(f));`,
    },
    {
      name: 'string style, utf8',
      code: `${FS}JSON.parse(fs.readFileSync(f, 'utf8'));`,
    },
    {
      name: 'string style, object utf8',
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding: 'utf-8' }));`,
    },
    {
      name: 'string style, other encoding',
      code: `${FS}JSON.parse(fs.readFileSync(f, 'latin1'));`,
    },
    {
      name: 'string style, options with flag',
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding: null, flag: 'r' }));`,
    },
    {
      name: 'string style, spread options',
      code: `${FS}JSON.parse(fs.readFileSync(f, { ...o }));`,
    },
    {
      name: 'string style, computed key options',
      code: `${FS}JSON.parse(fs.readFileSync(f, { [k]: undefined }));`,
    },
    {
      name: 'string style, method options',
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding() {} }));`,
    },
    {
      name: 'string style, non-literal encoding',
      code: `${FS}JSON.parse(fs.readFileSync(f, enc));`,
    },
    {
      name: 'buffer style, no encoding',
      options: ['buffer'],
      code: `${FS}JSON.parse(fs.readFileSync(f));`,
    },
    {
      name: 'buffer style, other encoding',
      options: ['buffer'],
      code: `${FS}JSON.parse(fs.readFileSync(f, 'latin1'));`,
    },
    {
      name: 'buffer style, buffer options',
      options: ['buffer'],
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding: null }));`,
    },
    {
      name: 'buffer style, spread options',
      options: ['buffer'],
      code: `${FS}JSON.parse(fs.readFileSync(f, { ...o }));`,
    },
    {
      name: 'not an fs module',
      code: "import fs from 'other';\nJSON.parse(fs.readFileSync(f));",
    },
    { name: 'unknown receiver', code: 'JSON.parse(fs.readFileSync(f));' },
    { name: 'other method', code: `${FS}JSON.parse(fs.statSync(f));` },
    { name: 'optional call', code: `${FS}JSON.parse(fs.readFileSync?.(f));` },
    { name: 'optional member', code: `${FS}JSON.parse(fs?.readFileSync(f));` },
    { name: 'spread args', code: `${FS}JSON.parse(fs.readFileSync(...a));` },
    { name: 'three args', code: `${FS}JSON.parse(fs.readFileSync(a, b, c));` },
    {
      name: 'named import of other function',
      code: "import { statSync } from 'fs';\nJSON.parse(statSync(f));",
    },
    { name: 'non-JSON.parse', code: `${FS}Foo.parse(fs.readFileSync(f));` },
    {
      name: 'JSON.parse with reviver',
      code: `${FS}JSON.parse(fs.readFileSync(f), r);`,
    },
    {
      name: 'optional JSON.parse',
      code: `${FS}JSON.parse?.(fs.readFileSync(f));`,
    },
    { name: 'non-call argument', code: `${FS}JSON.parse('{}');` },
    {
      name: 'variable used twice',
      code: `${FS}const t = fs.readFileSync(f);\nuse(t);\nJSON.parse(t);`,
    },
    {
      name: 'let variable',
      code: `${FS}let t = fs.readFileSync(f);\nJSON.parse(t);`,
    },
    {
      name: 'destructured variable',
      code: `${FS}const { t } = fs.readFileSync(f);\nJSON.parse(t);`,
    },
    { name: 'variable without init', code: `${FS}let t;\nJSON.parse(t);` },
    {
      name: 'variable init not a call',
      code: `${FS}const t = 1;\nJSON.parse(t);`,
    },
    { name: 'undeclared identifier', code: `${FS}JSON.parse(t);` },
    { name: 'parameter', code: `${FS}function g(t) { return JSON.parse(t); }` },
    {
      name: 'named import with string name',
      code: "import { 'x' as y } from 'fs';\nJSON.parse(y(f));",
    },
  ],
  invalid: [
    {
      name: 'computed method',
      code: `${FS}JSON.parse(fs['readFileSync'](f));`,
      output: `${FS}JSON.parse(fs['readFileSync'](f, 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'computed JSON[parse]',
      code: `${FS}JSON['parse'](fs.readFileSync(f));`,
      output: `${FS}JSON['parse'](fs.readFileSync(f, 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'add utf8',
      code: `${FS}JSON.parse(fs.readFileSync(f));`,
      output: `${FS}JSON.parse(fs.readFileSync(f, 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'add utf8 with trailing comma',
      code: `${FS}JSON.parse(fs.readFileSync(f,));`,
      output: `${FS}JSON.parse(fs.readFileSync(f, 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'add utf8 after parenthesised arg',
      code: `${FS}JSON.parse(fs.readFileSync((f)));`,
      output: `${FS}JSON.parse(fs.readFileSync((f), 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'null encoding',
      code: `${FS}JSON.parse(fs.readFileSync(f, null));`,
      output: `${FS}JSON.parse(fs.readFileSync(f, 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'undefined encoding option',
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding: undefined }));`,
      output: `${FS}JSON.parse(fs.readFileSync(f, 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'null encoding option',
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding: null }));`,
      output: `${FS}JSON.parse(fs.readFileSync(f, 'utf8'));`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'comment in options is kept (no fix)',
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding: null /* c */ }));`,
      output: null,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'awaited promise read',
      code: "import fs from 'node:fs/promises';\nJSON.parse(await fs.readFile(f));",
      output:
        "import fs from 'node:fs/promises';\nJSON.parse(await fs.readFile(f, 'utf8'));",
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'named import',
      code: "import { readFileSync as rd } from 'fs';\nJSON.parse(rd(f));",
      output:
        "import { readFileSync as rd } from 'fs';\nJSON.parse(rd(f, 'utf8'));",
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'namespace import',
      code: "import * as fs from 'fs';\nJSON.parse(fs.readFileSync(f));",
      output:
        "import * as fs from 'fs';\nJSON.parse(fs.readFileSync(f, 'utf8'));",
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'once-used const',
      code: `${FS}const t = fs.readFileSync(f);\nJSON.parse(t);`,
      output: `${FS}const t = fs.readFileSync(f, 'utf8');\nJSON.parse(t);`,
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'once-used awaited const in a function',
      code: "import fs from 'fs/promises';\nasync function g() { const t = await fs.readFile(f);\nreturn JSON.parse(t); }",
      output:
        "import fs from 'fs/promises';\nasync function g() { const t = await fs.readFile(f, 'utf8');\nreturn JSON.parse(t); }",
      errors: [{ messageId: 'preferString' }],
    },
    {
      name: 'buffer style removes utf8',
      options: ['buffer'],
      code: `${FS}JSON.parse(fs.readFileSync(f, 'utf8'));`,
      output: `${FS}JSON.parse(fs.readFileSync(f));`,
      errors: [{ messageId: 'preferBuffer' }],
    },
    {
      name: 'buffer style removes object utf-8',
      options: ['buffer'],
      code: `${FS}JSON.parse(fs.readFileSync(f, { encoding: 'UTF-8' }));`,
      output: `${FS}JSON.parse(fs.readFileSync(f));`,
      errors: [{ messageId: 'preferBuffer' }],
    },
  ],
});
