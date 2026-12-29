import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferAwait } from '../rules/prefer-await';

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

ruleTester.run('prefer-await', preferAwait, {
  valid: [
    {
      name: 'await already',
      code: 'async function f() { const v = await p; return v; }',
    },
    { name: 'void discarded', code: 'void p.then(log);' },
    { name: 'not a promise-named method', code: 'list.map(fn);' },
    { name: 'unknown computed member', code: 'p[method](log);' },
    { name: 'a voided chain', code: 'void p.then(a).catch(b).finally(c);' },
  ],
  invalid: [
    {
      name: 'then',
      code: 'p.then(log);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'catch',
      code: 'p.catch(handle);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'finally',
      code: 'p.finally(done);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'every link of a chain',
      code: 'p.then(a).catch(b).finally(c);',
      errors: [
        { messageId: 'preferAwait' },
        { messageId: 'preferAwait' },
        { messageId: 'preferAwait' },
      ],
    },
    {
      name: 'no arguments',
      code: 'p.then();',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'spread arguments',
      code: 'p.then(...handlers);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'optional member',
      code: 'p?.then(log);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'optional call',
      code: 'p.then?.(log);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'computed member',
      code: 'p["then"](log);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'const method name',
      code: 'const method = "catch";\np[method](log);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'assigned',
      code: 'const r = p.then((v) => v + 1);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'returned',
      code: 'function f() { return fetch(u).then((r) => r.json()); }',
      errors: [{ messageId: 'preferAwait' }],
    },
  ],
});

ruleTester.run('prefer-await (branches)', preferAwait, {
  valid: [],
  invalid: [
    {
      name: 'a global used as the computed name is unknown, the chain link still reports',
      code: 'p.then(a)[Symbol](b);',
      errors: [{ messageId: 'preferAwait' }],
    },
    {
      name: 'void does not cover a link through an unknown member',
      code: 'void p.then(a)[x]();',
      errors: [{ messageId: 'preferAwait' }],
    },
  ],
});
