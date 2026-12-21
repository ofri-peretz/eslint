/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noDuplicateString } from '../../rules/maintainability/no-duplicate-string';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-duplicate-string', noDuplicateString, {
  valid: [
    { name: 'twice only', code: 'f("hello world!"); f("hello world!");' },
    {
      name: 'short strings',
      code: 'f("abc def"); f("abc def"); f("abc def");',
    },
    {
      name: 'no separator',
      code: 'f("abcdefghijklmnop"); f("abcdefghijklmnop"); f("abcdefghijklmnop");',
    },
    {
      name: 'import sources',
      code: 'import a from "./some-module-path"; import b from "./some-module-path"; export * from "./some-module-path";',
    },
    {
      name: 'export from sources',
      code: 'export { a } from "./some-module-path"; export { b } from "./some-module-path"; export { c } from "./some-module-path";',
    },
    {
      name: 'require and dynamic import',
      code: 'require("./some-module-path"); require("./some-module-path"); import("./some-module-path");',
    },
    {
      name: 'object keys',
      code: 'x = { "some-long-key": 1 }; y = { "some-long-key": 1 }; z = { "some-long-key": 1 };',
    },
    {
      name: 'class members and type members',
      code: 'class A { "some-long-key" = 1; "some-long-key"() {} }\ninterface I { "some-long-key": 1 }\nclass B { "some-long-key" = 2 }',
    },
    {
      name: 'member access',
      code: 'a["some-long-key"]; b["some-long-key"]; c["some-long-key"];',
    },
    {
      name: 'JSX attributes',
      code: 'x = <a b="some long text" c="some long text" d="some long text" />;',
    },
    {
      name: 'directives',
      code: '"use strict long"; function f() { "use strict long"; } function g() { "use strict long"; }',
    },
    {
      name: 'type literals',
      code: 'type A = "some-long-type"; type B = "some-long-type"; type C = "some-long-type";',
    },
    {
      name: 'mime types',
      code: 'f("application/json"); f("application/json"); f("application/json");',
    },
    {
      name: 'template literals',
      code: 'f(`some long text`); f(`some long text`); f(`some long text`);',
    },
    {
      name: 'a custom threshold of five',
      code: 'f("some long text"); f("some long text"); f("some long text"); f("some long text");',
      options: [{ threshold: 5 }],
    },
    {
      name: 'ignoreStrings',
      code: 'f("some long text"); f("some long text"); f("some long text");',
      options: [{ ignoreStrings: 'other, some long text' }],
    },
    {
      name: 'a module declaration and external import',
      code: 'declare module "some-long-module" {}\ndeclare module "some-long-module" {}\nimport x = require("some-long-module");',
    },
    {
      name: 'a non-string literal',
      code: 'f(1234567890); f(1234567890); f(1234567890);',
    },
    {
      name: 'a non-require call with a computed property',
      code: 'x = { ["some-long-key"]: 1 }; y = { ["some-long-key"]: 1 };',
    },
    {
      name: 'describe and it titles repeated across suites',
      filename: 'src/cart.test.ts',
      code: `
        describe('adds an item', () => { it('returns the new total', () => {}); });
        describe('removes an item', () => { it('returns the new total', () => {}); });
        describe('clears the cart', () => { it('returns the new total', () => {}); });
      `,
    },
    {
      name: 'fixture strings in a test directory',
      filename: 'test/validators.js',
      code: `
        assert.equal(isEmail('foo@bar.example'), true);
        assert.equal(isURL('foo@bar.example'), false);
        assert.equal(isFQDN('foo@bar.example'), false);
      `,
    },
    {
      name: 'expect messages in a spec file',
      filename: 'packages/api/users.spec.tsx',
      code: `
        expect(a, 'should reject the request').toBe(false);
        expect(b, 'should reject the request').toBe(false);
        expect(c, 'should reject the request').toBe(false);
      `,
    },
    {
      name: 'a root test.js, the layout of small npm packages',
      filename: 'test.js',
      code: `
        t.equal(process('# Hello world'), a, 'should compile markdown');
        t.equal(process('# Hello world'), b, 'should compile markdown');
        t.equal(process('# Hello world'), c, 'should compile markdown');
      `,
    },
    {
      name: 'an examples directory',
      filename: 'examples/express/server.js',
      code: `
        app.get('/a', (req, res) => res.send('Hello from example'));
        app.get('/b', (req, res) => res.send('Hello from example'));
        app.get('/c', (req, res) => res.send('Hello from example'));
      `,
    },
    {
      name: 'a sample directory',
      filename: 'sample/sample1-simple-validation/app.ts',
      code: `
        a.title = 'Hello class-validator';
        b.title = 'Hello class-validator';
        c.title = 'Hello class-validator';
      `,
    },
  ],
  invalid: [
    {
      name: 'in assignments, arrays and declarators',
      code: 'const a = "some long text", b = ["some long text"]; c = "some long text";',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'three uses',
      code: 'f("some long text"); f("some long text"); f("some long text");',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'lower threshold',
      code: 'f("some long text"); g("some long text");',
      options: [{ threshold: 2 }],
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'two different strings',
      code: 'f("some long text"); f("some long text"); f("some long text"); g("other long text"); g("other long text"); g("other long text");',
      errors: [
        { messageId: 'duplicateString' },
        { messageId: 'duplicateString' },
      ],
    },
    {
      name: 'a call that is not require',
      code: 'x("some long text"); x("some long text"); x("some long text");',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'a computed key counts',
      code: 'x = { ["some long text"]: 1, ["some long text"]: 2, ["some long text"]: 3 };',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'a member callee that is not require',
      code: 'a.require("some long text"); a.require("some long text"); a.require("some long text");',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'an expression statement that is not a directive',
      code: 'function f() { x; "some long text"; }\nf("some long text"); f("some long text");',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'source files with test-like names still report',
      filename: 'src/latest/contest-examples.ts',
      code: 'f("some long text"); f("some long text"); f("some long text");',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'an absolute source path under the working directory',
      filename: `${process.cwd()}/src/a.js`,
      code: 'f("some long text"); f("some long text"); f("some long text");',
      errors: [{ messageId: 'duplicateString' }],
    },
    {
      name: 'ignoreTestFiles: false reports in a test file',
      filename: 'src/cart.test.ts',
      code: 'it("returns the new total"); it("returns the new total"); it("returns the new total");',
      options: [{ ignoreTestFiles: false }],
      errors: [{ messageId: 'duplicateString' }],
    },
  ],
});
