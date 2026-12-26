import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { catchErrorName } from './catch-error-name';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const errors = [{ messageId: 'violation' as const }];
const clause = (n: string) => `try {} catch (${n}) { log(${n}); }`;

ruleTester.run('catch-error-name', catchErrorName, {
  valid: [
    { name: 'accepts: error', code: clause('error') },
    {
      name: 'accepts: numbered and underscored',
      code: clause('error2') + clause('error_'),
    },
    {
      name: 'accepts: descriptive suffix',
      code: clause('readError') + clause('read_error') + clause('_error'),
    },
    { name: 'accepts: no binding', code: 'try {} catch {}' },
    { name: 'accepts: destructured', code: 'try {} catch ({ message }) {}' },
    {
      name: 'accepts: unused underscore',
      code: 'try {} catch (_) {} p.catch((_e) => 1);',
    },
    {
      name: 'accepts: schema catch context',
      code: 's.catch((ctx) => ctx.input); s.catch((context) => context.input);',
    },
    {
      name: 'accepts: then without rejection handler',
      code: 'p.then((value) => value);',
    },
    {
      name: 'accepts: not a handler shape',
      code: 'p.catch(); p.catch(a, (e) => e); p.catch(handle); foo((e) => e); p.map((e) => e); p.catch(() => 1);',
    },
    {
      name: 'accepts: ignored pattern',
      code: clause('err'),
      options: [{ ignore: ['^err$'] }],
    },
    {
      name: 'accepts: configured name',
      code: clause('err') + clause('readErr'),
      options: [{ name: 'err' }],
    },
  ],
  invalid: [
    { name: 'reports: catch clause', code: clause('e'), errors },
    { name: 'reports: used underscore', code: clause('_'), errors },
    { name: 'reports: unused plain name', code: 'try {} catch (e) {}', errors },
    { name: 'reports: ctx in a catch clause', code: clause('ctx'), errors },
    { name: 'reports: promise catch', code: 'p.catch((e) => log(e));', errors },
    {
      name: 'reports: function handler',
      code: 'p.catch(function (e) { log(e); });',
      errors,
    },
    {
      name: 'reports: then rejection handler',
      code: 'p.then(ok, (e) => log(e));',
      errors,
    },
    {
      name: 'reports: computed method',
      code: "p['catch']((e) => log(e));",
      errors,
    },
  ],
});
