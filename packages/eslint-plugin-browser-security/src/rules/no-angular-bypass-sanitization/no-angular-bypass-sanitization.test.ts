import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as vitest from 'vitest';

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

import { noAngularBypassSanitization } from './index';

const err = [{ messageId: 'bypassSanitization' as const }];
const head = `import { DomSanitizer } from '@angular/platform-browser';\n`;

ruleTester.run('no-angular-bypass-sanitization', noAngularBypassSanitization, {
  valid: [
    {
      name: 'inject reached through a call, not a name',
      code: `${head}const s = injector()(DomSanitizer); s.bypassSecurityTrustHtml(x);`,
    },
    {
      name: 'a computed bypass method that is not known',
      code: `${head}const s: DomSanitizer = x; s[method](y);`,
    },
    {
      name: 'a sanitizer on an object that is not this',
      code: `${head}class A { constructor(private s: DomSanitizer) {} f(x) { return other.s.bypassSecurityTrustHtml(x); } }`,
    },
    {
      name: 'a destructured parameter and variable',
      code: `${head}function f({ a }: DomSanitizer) { const { b } = inject(DomSanitizer); }`,
    },
    {
      name: 'a computed field name',
      code: `${head}class A { [key]: DomSanitizer; }`,
    },
    {
      name: 'a constant string cannot carry attacker input',
      code: `${head}class A { constructor(private s: DomSanitizer) {} f() { return this.s.bypassSecurityTrustHtml('<b>hi</b>'); } }`,
    },
    {
      name: 'a template literal with no substitution',
      code: `${head}class A { constructor(private s: DomSanitizer) {} f() { return this.s.bypassSecurityTrustUrl(\`/home\`); } }`,
    },
    {
      name: 'a method with the same name on a non-sanitizer',
      code: `class A { constructor(private s: Other) {} f(x) { return this.s.bypassSecurityTrustHtml(x); } }`,
    },
    {
      name: 'DomSanitizer imported from somewhere else',
      code: `import { DomSanitizer } from './my-sanitizer';
class A { constructor(private s: DomSanitizer) {} f(x) { return this.s.bypassSecurityTrustHtml(x); } }`,
    },
    {
      name: 'a receiver nothing proves is a sanitizer',
      code: `function f(sanitizer, x) { return sanitizer.bypassSecurityTrustHtml(x); }`,
    },
    {
      name: 'the sanitize method is not a bypass',
      code: `${head}class A { constructor(private s: DomSanitizer) {} f(x) { return this.s.sanitize(1, x); } }`,
    },
    {
      name: 'an unrelated method on the sanitizer',
      code: `${head}class A { constructor(private s: DomSanitizer) {} f(x) { return this.s.other(x); } }`,
    },
    {
      name: 'a call that is not a member call',
      code: `${head}function f(x) { return bypassSecurityTrustHtml(x); }`,
    },
    {
      name: 'a field typed as something else',
      code: `${head}class A { s: Other; f(x) { return this.s.bypassSecurityTrustHtml(x); } }`,
    },
  ],
  invalid: [
    {
      name: 'a variable from TestBed.inject()',
      code: `${head}const s = TestBed.inject(DomSanitizer); s.bypassSecurityTrustHtml(x);`,
      errors: err,
    },
    {
      name: 'constructor parameter property',
      code: `${head}class A { constructor(private sanitizer: DomSanitizer) {} f(x: string) { return this.sanitizer.bypassSecurityTrustHtml(x); } }`,
      errors: err,
    },
    {
      name: 'readonly parameter property',
      code: `${head}class A { constructor(private readonly s: DomSanitizer) {} f(x) { return this.s.bypassSecurityTrustUrl(x); } }`,
      errors: err,
    },
    {
      name: 'every bypass method',
      code: `${head}class A { constructor(private s: DomSanitizer) {}
f(x) { this.s.bypassSecurityTrustStyle(x); this.s.bypassSecurityTrustScript(x); this.s.bypassSecurityTrustResourceUrl(x); } }`,
      errors: [
        { messageId: 'bypassSanitization' },
        { messageId: 'bypassSanitization' },
        { messageId: 'bypassSanitization' },
      ],
    },
    {
      name: 'a plain function parameter',
      code: `${head}function f(sanitizer: DomSanitizer, x: string) { return sanitizer.bypassSecurityTrustHtml(x); }`,
      errors: err,
    },
    {
      name: 'an arrow function parameter',
      code: `${head}const f = (sanitizer: DomSanitizer, x: string) => sanitizer.bypassSecurityTrustHtml(x);`,
      errors: err,
    },
    {
      name: 'a parameter with a default value',
      code: `${head}function f(x, sanitizer: DomSanitizer = fallback) { return sanitizer.bypassSecurityTrustHtml(x); }`,
      errors: err,
    },
    {
      name: 'a class field with a type',
      code: `${head}class A { s: DomSanitizer; f(x) { return this.s.bypassSecurityTrustHtml(x); } }`,
      errors: err,
    },
    {
      name: 'a field from inject()',
      code: `import { inject } from '@angular/core';
${head}class A { s = inject(DomSanitizer); f(x) { return this.s.bypassSecurityTrustHtml(x); } }`,
      errors: err,
    },
    {
      name: 'a variable from inject()',
      code: `import { inject } from '@angular/core';
${head}const s = inject(DomSanitizer);
s.bypassSecurityTrustHtml(userInput);`,
      errors: err,
    },
    {
      name: 'a typed variable',
      code: `${head}let s: DomSanitizer;
s.bypassSecurityTrustHtml(userInput);`,
      errors: err,
    },
    {
      name: 'a renamed import',
      code: `import { DomSanitizer as DS } from '@angular/platform-browser';
class A { constructor(private s: DS) {} f(x) { return this.s.bypassSecurityTrustHtml(x); } }`,
      errors: err,
    },
    {
      name: 'a template literal with a substitution',
      code: `${head}class A { constructor(private s: DomSanitizer) {} f(x) { return this.s.bypassSecurityTrustHtml(\`<b>\${x}</b>\`); } }`,
      errors: err,
    },
    {
      name: 'no argument at all',
      code: `${head}class A { constructor(private s: DomSanitizer) {} f() { return this.s.bypassSecurityTrustHtml(); } }`,
      errors: err,
    },
  ],
});
