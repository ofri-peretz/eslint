import path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferAwait } from '../rules/prefer-await';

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

ruleTester.run('prefer-await (type-aware)', preferAwait, {
  valid: [
    {
      name: 'typed then without a callback',
      code: 'export {};\ndeclare const o: { then(): void };\no.then();',
      filename: 'src/typed-1.ts',
    },
    {
      name: 'a typed non-thenable',
      code: 'export {};\nclass Box { then(x: number) { return x; } }\ndeclare const b: { catch(f: () => void): void };\nb.catch(() => {});',
      filename: 'src/typed-2.ts',
    },
  ],
  invalid: [
    {
      name: 'typed thenable',
      code: 'export {};\ndeclare const t: { then(handler: (v: string) => void): void };\nt.then((v) => v);',
      filename: 'src/typed-3.ts',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'typed promise',
      code: 'export {};\ndeclare const p: Promise<number>;\np.then((v) => v);',
      filename: 'src/typed-4.ts',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'untyped any is reported',
      code: 'export {};\ndeclare const p: any;\np.then((v) => v);',
      filename: 'src/typed-5.ts',
      errors: [{ messageId: 'preferAwait' }],
    },
  ],
});

ruleTester.run('prefer-await (type-aware branches)', preferAwait, {
  valid: [
    {
      name: 'a union with no thenable member',
      code: 'export {};\ndeclare const v: { catch(x: number): void } | { catch(): void };\nv.catch();',
      filename: 'src/typed-1.ts',
    },
  ],
  invalid: [
    {
      name: 'a union with a thenable member',
      code: 'export {};\ndeclare const v: Promise<number> | { then(x: number): void };\nv.then((x: number) => x);',
      filename: 'src/typed-3.ts',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'then typed any',
      code: 'export {};\ndeclare const o: { then: any; catch(): void };\no.catch();',
      filename: 'src/typed-3.ts',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'a callback parameter typed any',
      code: 'export {};\ndeclare const o: { then(cb: any): void };\no.then(log);',
      filename: 'src/typed-3.ts',
      errors: [{ messageId: 'preferAwait' }],
    },
  ],
});
