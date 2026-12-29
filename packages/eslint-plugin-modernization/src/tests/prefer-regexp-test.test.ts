import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as path from 'node:path';
import { afterAll, describe, it } from 'vitest';
import { preferRegexpTest } from '../rules/prefer-regexp-test';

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

const fixtures = path.join(__dirname, 'fixtures');
const typed = {
  filename: 'file.ts',
  languageOptions: {
    parserOptions: { project: './tsconfig.json', tsconfigRootDir: fixtures },
  },
};

ruleTester.run('prefer-regexp-test', preferRegexpTest, {
  valid: [
    {
      name: 'test() already returns a boolean',
      code: 'if (/a/.test(s)) {}',
    },
    {
      name: 'the matches are used',
      code: 'const m = s.match(/a/);\nuse(m);',
    },
    {
      name: 'search() answers a different question',
      code: 'if (s.search(/a/) > 0) {}',
    },
    {
      name: 'match with no argument',
      code: 'if (s.match()) {}',
    },
    {
      name: 'match with two arguments',
      code: 'if (s.match(a, b)) {}',
    },
    {
      name: 'a spread argument',
      code: 'if (s.match(...a)) {}',
    },
    {
      name: 'the value of a || is used',
      code: 'const x = s.match(/a/) || [];',
    },
    {
      name: 'another method',
      code: "if (s.includes('a')) {}",
    },
    {
      name: 'optional chaining is left alone',
      code: 'if (s?.match(/a/)) {}',
    },
    {
      name: 'a string argument is not a RegExp',
      code: "if (s.match('a')) {}",
    },
    {
      name: 'a computed member',
      code: "if (s['other'](/a/)) {}",
    },
    {
      name: 'a number receiver',
      code: 'const n = 1;\nif (n.match(/a/)) {}',
    },
    {
      name: 'an array annotation',
      code: 'declare const a: string[];\nif (a.match(/a/)) {}',
    },
    {
      name: 'an Array reference',
      code: 'declare const a: Array<string>;\nif (a.match(/a/)) {}',
    },
    {
      name: 'a boolean annotation',
      code: 'declare const a: boolean;\nif (a.match(/a/)) {}',
    },
    {
      name: 'undefined is not text',
      code: 'if (undefined.match(/a/)) {}',
    },
    {
      name: 'an array literal receiver',
      code: 'if ([1].match(/a/)) {}',
    },
    {
      name: 'an object pattern',
      code: 'if (s.match({})) {}',
    },
    {
      name: 'a number pattern',
      code: 'if (s.match(1)) {}',
    },
    {
      name: 'a length that is compared otherwise',
      code: 'if (s.match(/a/).length > 1) {}',
    },
    {
      name: 'a negated length keeps the null error',
      code: 'if (!s.match(/a/).length) {}',
    },
    {
      name: 'a length value',
      code: 'const n = s.match(/a/).length;',
    },
    {
      name: 'search used as an index',
      code: 'const at = s.search(/a/);',
    },
    {
      name: 'search compared with another value',
      code: 'const b = s.search(/a/) === 2;',
    },
    {
      name: 'an optional member receiver',
      code: 'if (a?.b?.match(/a/)) {}',
    },
    {
      name: 'a typed number receiver',
      code: 'declare function f(): number;\nif (f().match(/a/)) {}',
      ...typed,
    },
    {
      name: 'an optional chain receiver is left alone',
      code: 'if (a?.b.match(/a/)) {}',
    },
    {
      name: 'a shadowed Boolean',
      code: "const Boolean = g; Boolean('a'.match(/a/));",
    },
    {
      name: 'a shadowed undefined',
      code: "function f(undefined) { return 'a'.match(/a/) === undefined; }",
    },
  ],
  invalid: [
    {
      name: 'match() used only as a condition builds an unused array',
      code: 'if (s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (/a/.test(s)) {}',
    },
    {
      name: 'exec() used only as a condition builds an unused array',
      code: 'if (/a/.exec(s)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (/a/.test(s)) {}',
    },
    {
      name: 'negated match',
      code: 'if (!s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (!/a/.test(s)) {}',
    },
    {
      name: 'double negation',
      code: 'const b = !!s.match(/a/);',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = !!/a/.test(s);',
    },
    {
      name: 'Boolean()',
      code: 'const b = Boolean(s.match(/a/));',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = Boolean(/a/.test(s));',
    },
    {
      name: 'a ternary test',
      code: 'const b = s.match(/a/) ? 1 : 2;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = /a/.test(s) ? 1 : 2;',
    },
    {
      name: 'a while test',
      code: 'while (/a/.exec(s)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'while (/a/.test(s)) {}',
    },
    {
      name: 'a for test',
      code: 'for (;s.match(/a/);) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'for (;/a/.test(s);) {}',
    },
    {
      name: 'a do while test',
      code: 'do {} while (s.match(/a/));',
      errors: [{ messageId: 'preferTest' }],
      output: 'do {} while (/a/.test(s));',
    },
    {
      name: 'the left side of && in a condition',
      code: 'if (s.match(/a/) && y) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (/a/.test(s) && y) {}',
    },
    {
      name: 'new RegExp',
      code: 'if (s.match(new RegExp(p))) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            {
              messageId: 'suggestTest',
              output: 'if (new RegExp(p).test(s)) {}',
            },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'a RegExp variable',
      code: 'const re = /a/;\nif (s.match(re)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'const re = /a/;\nif (re.test(s)) {}',
    },
    {
      name: 'exec with a sticky flag',
      code: 'if (/a/y.exec(s)) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            { messageId: 'suggestTest', output: 'if (/a/y.test(s)) {}' },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'a template receiver',
      code: 'if (`a${b}`.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (/a/.test(`a${b}`)) {}',
    },
    {
      name: 'a concatenation receiver',
      code: "if ((a + 'b').match(/a/)) {}",
      errors: [{ messageId: 'preferTest' }],
      output: "if (/a/.test(a + 'b')) {}",
    },
    {
      name: 'a conditional receiver',
      code: "if ((c ? 'a' : d).match(/a/)) {}",
      errors: [{ messageId: 'preferTest' }],
      output: "if (/a/.test(c ? 'a' : d)) {}",
    },
    {
      name: 'a sequence receiver',
      code: "if ((a, 'b').match(/a/)) {}",
      errors: [{ messageId: 'preferTest' }],
      output: "if (/a/.test(a, 'b')) {}",
    },
    {
      name: 'a sequence pattern',
      code: 'if (s.match((a, /b/))) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            { messageId: 'suggestTest', output: 'if ((a, /b/).test(s)) {}' },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'a string annotation',
      code: 'declare const s: string;\nif (s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'declare const s: string;\nif (/a/.test(s)) {}',
    },
    {
      name: 'a String annotation',
      code: 'declare const s: String;\nif (s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'declare const s: String;\nif (/a/.test(s)) {}',
    },
    {
      name: 'a union with string',
      code: 'declare const s: string | number;\nif (s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'declare const s: string | number;\nif (/a/.test(s)) {}',
    },
    {
      name: 'an as assertion',
      code: 'if ((x as string).match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (/a/.test(x as string)) {}',
    },
    {
      name: 'a non null assertion',
      code: 'if (x!.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (/a/.test(x!)) {}',
    },
    {
      name: 'an as unknown type',
      code: 'if ((x as Foo).match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'if (/a/.test(x as Foo)) {}',
    },
    {
      name: 'a const string',
      code: 'const s = "a";\nif (s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'const s = "a";\nif (/a/.test(s)) {}',
    },
    {
      name: 'a RegExp annotation',
      code: 'declare const re: RegExp;\nif (s.match(re)) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            {
              messageId: 'suggestTest',
              output: 'declare const re: RegExp;\nif (re.test(s)) {}',
            },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'length as a condition',
      code: 'if (s.match(/a/).length) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            { messageId: 'suggestTest', output: 'if (/a/.test(s)) {}' },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'length greater than zero',
      code: 'if (s.match(/a/).length > 0) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            { messageId: 'suggestTest', output: 'if (/a/.test(s)) {}' },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'Boolean of length',
      code: 'const b = Boolean(s.match(/a/).length);',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            {
              messageId: 'suggestTest',
              output: 'const b = Boolean(/a/.test(s));',
            },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'optional length',
      code: 'if (s.match(/a/)?.length) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            { messageId: 'suggestTest', output: 'if (/a/.test(s)) {}' },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'search not minus one',
      code: 'const b = s.search(/a/) !== -1;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = /a/.test(s);',
    },
    {
      name: 'search loose not minus one',
      code: 'const b = s.search(/a/) != -1;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = /a/.test(s);',
    },
    {
      name: 'search greater than minus one',
      code: 'const b = s.search(/a/) > -1;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = /a/.test(s);',
    },
    {
      name: 'search at least zero',
      code: 'const b = s.search(/a/) >= 0;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = /a/.test(s);',
    },
    {
      name: 'search equals minus one',
      code: 'const b = s.search(/a/) === -1;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = !/a/.test(s);',
    },
    {
      name: 'search loose equals minus one',
      code: 'const b = s.search(/a/) == -1;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = !/a/.test(s);',
    },
    {
      name: 'search below zero',
      code: 'const b = s.search(/a/) < 0;',
      errors: [{ messageId: 'preferTest' }],
      output: 'const b = !/a/.test(s);',
    },
    {
      name: 'a negated search after return',
      code: 'function f(s) { return(s.search(/a/) === -1); }',
      errors: [{ messageId: 'preferTest' }],
      output: 'function f(s) { return(!/a/.test(s)); }',
    },
    {
      name: 'a comment keeps the report without a fix',
      code: 'if (s.match(/* why */ /a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: null,
    },
    {
      name: 'a typed receiver',
      code: 'declare function f(): string;\nif (f().match(/a/)) {}',
      ...typed,
      errors: [{ messageId: 'preferTest' }],
      output: 'declare function f(): string;\nif (/a/.test(f())) {}',
    },
    {
      name: 'a typed RegExp subclass',
      code: 'class R extends RegExp {}\ndeclare function p(): R;\nif (s.match(p())) {}',
      ...typed,
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            {
              messageId: 'suggestTest',
              output:
                'class R extends RegExp {}\ndeclare function p(): R;\nif (p().test(s)) {}',
            },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'a typed generic',
      code: 'function g<T extends string>(t: () => T) { if (t().match(/a/)) {} }',
      ...typed,
      errors: [{ messageId: 'preferTest' }],
      output:
        'function g<T extends string>(t: () => T) { if (/a/.test(t())) {} }',
    },
    {
      name: 'a typed any',
      code: 'declare function f(): any;\nif (f().match(/a/)) {}',
      ...typed,
      errors: [{ messageId: 'preferTest' }],
      output: 'declare function f(): any;\nif (/a/.test(f())) {}',
    },
    {
      name: 'an unconstrained generic',
      code: 'function g<T>(t: () => any & T) { if (t().match(/a/)) {} }',
      ...typed,
      errors: [{ messageId: 'preferTest' }],
      output: 'function g<T>(t: () => any & T) { if (/a/.test(t())) {} }',
    },
    {
      name: 'a parenthesised optional receiver gets a suggestion only',
      code: 'if ((a?.b).match(/a/)) {}',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            { messageId: 'suggestTest', output: 'if (/a/.test(a?.b)) {}' },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'a redeclared name is unknown',
      code: 'var s = 1; var s = 2;\nif (s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'var s = 1; var s = 2;\nif (/a/.test(s)) {}',
    },
    {
      name: 'a long concatenation is unknown at depth',
      code: "if ((a + b + c + d + e + f + 'x').match(/a/)) {}",
      errors: [{ messageId: 'preferTest' }],
      output: "if (/a/.test(a + b + c + d + e + f + 'x')) {}",
    },
    {
      name: 'a const of unknown value',
      code: 'const s = read();\nif (s.match(/a/)) {}',
      errors: [{ messageId: 'preferTest' }],
      output: 'const s = read();\nif (/a/.test(s)) {}',
    },
    {
      name: 'a typed union with string',
      code: 'declare function f(): string | number;\nif (f().match(/a/)) {}',
      ...typed,
      errors: [{ messageId: 'preferTest' }],
      output: 'declare function f(): string | number;\nif (/a/.test(f())) {}',
    },
    {
      name: 'an unconstrained type parameter',
      code: 'function g<T>(t: () => T) { if (t().match(/a/)) {} }',
      ...typed,
      errors: [{ messageId: 'preferTest' }],
      output: 'function g<T>(t: () => T) { if (/a/.test(t())) {} }',
    },
    {
      name: 'an annotation that says nothing',
      code: 'function f(s: typeof a) { if (s.match(b)) {} }',
      errors: [
        {
          messageId: 'preferTest',
          suggestions: [
            {
              messageId: 'suggestTest',
              output: 'function f(s: typeof a) { if (b.test(s)) {} }',
            },
          ],
        },
      ],
      output: null,
    },
    {
      name: 'a shadowed Boolean is still an if test',
      code: "const Boolean = 1; if ('a'.match(/a/)) {}",
      errors: [{ messageId: 'preferTest' }],
      output: "const Boolean = 1; if (/a/.test('a')) {}",
    },
    {
      name: 'a negated search right after return',
      code: "function f() { return'abc'.search(/a/) === -1; }",
      errors: [{ messageId: 'preferTest' }],
      output: "function f() { return !/a/.test('abc'); }",
    },
  ],
});
