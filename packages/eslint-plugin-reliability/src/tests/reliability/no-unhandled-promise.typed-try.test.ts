/**
 * Type evidence inside a catch-guarded `try`: what `sonarjs/no-try-promise`
 * reads from the checker.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import * as path from 'node:path';
import { noUnhandledPromise as rule } from '../../rules/error-handling/no-unhandled-promise';

RuleTester.afterAll = afterAll;
// building the program is paid by the first case
RuleTester.it = (text, callback) => it(text, callback, 120_000);
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      tsconfigRootDir: path.resolve(__dirname, '../../../'),
      projectService: {
        allowDefaultProject: ['src/*.ts'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});

const decl = 'declare function save(): Promise<void>; ';
const report = [{ messageId: 'unhandledPromise' as const }];

const typed = <T extends { code: string }>(cases: T[]) =>
  cases.map((c) => ({ ...c, filename: 'src/typed-try.ts' }));

describe('no-unhandled-promise — typed calls in try', () => {
  ruleTester.run('typed try', rule, {
    valid: typed([
      { name: 'allows: `${decl} save();`', code: `${decl} save();` },
      {
        name: 'allows: `${decl} try { save(); } finally { done(); }`',
        code: `${decl} try { save(); } finally { done(); }`,
      },
      {
        name: 'allows: `${decl} try { work(); } catch { save(); }`',
        code: `${decl} try { work(); } catch { save(); }`,
      },
      {
        name: 'allows: `${decl} try { work(); } catch {} finally { save(); }`',
        code: `${decl} try { work(); } catch {} finally { save(); }`,
      },
      {
        name: 'allows: `${decl} try { const later = () => { save(); }; } catch {}`',
        code: `${decl} try { const later = () => { save(); }; } catch {}`,
      },
      {
        name: 'allows: `${decl} try { function later() { save(); } } catch {}`',
        code: `${decl} try { function later() { save(); } } catch {}`,
      },
      {
        name: 'allows: `${decl} async function f() { try { await save(); } catch {} }`',
        code: `${decl} async function f() { try { await save(); } catch {} }`,
      },
      {
        name: 'allows: declare function read(): string; try { read(); } catch {}',
        code: 'declare function read(): string; try { read(); } catch {}',
      },
      {
        name: 'allows: declare function load(): any; try { load(); } catch {}',
        code: 'declare function load(): any; try { load(); } catch {}',
      },
      {
        name: 'allows: declare function box(): { then: number }; try { box(); } catch {}',
        code: 'declare function box(): { then: number }; try { box(); } catch {}',
      },
    ]),
    invalid: typed([
      {
        name: 'reports: `${decl} try { save(); } catch {}`',
        code: `${decl} try { save(); } catch {}`,
        errors: report,
      },
      {
        name: 'reports: `${decl} try { try { save(); } finally {} } catch {}`',
        code: `${decl} try { try { save(); } finally {} } catch {}`,
        errors: report,
      },
      {
        name: 'reports: `${decl} function f(on: boolean) { try { if (on) { save(); } } catch {} }`',
        code: `${decl} function f(on: boolean) { try { if (on) { save(); } } catch {} }`,
        errors: report,
      },
      {
        name: 'a union with a promise member',
        code: 'declare function maybe(): Promise<void> | undefined; try { maybe(); } catch {}',
        errors: report,
      },
      {
        name: 'a denylisted method name that is a promise by type',
        code: 'declare const repo: { find(): Promise<number> }; try { repo.find(); } catch {}',
        errors: report,
      },
    ]),
  });
});
