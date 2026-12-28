/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidUrlProtocolComparison } from './no-invalid-url-protocol-comparison';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run(
  'no-invalid-url-protocol-comparison',
  noInvalidUrlProtocolComparison,
  {
    valid: [
      {
        name: "allows: const u = new URL(x); u.protocol === 'https:';",
        code: "const u = new URL(x); u.protocol === 'https:';",
      },
      {
        name: "allows: new URL(u).protocol === 'https:';",
        code: "new URL(u).protocol === 'https:';",
      },
      {
        name: "allows: x.protocol === 'https';",
        code: "x.protocol === 'https';",
      },
      {
        name: 'allows: new URL(u).protocol === scheme;',
        code: 'new URL(u).protocol === scheme;',
      },
      {
        name: "allows: new URL(u).protocol > 'https';",
        code: "new URL(u).protocol > 'https';",
      },
      {
        name: "allows: new URL(u).host === 'https';",
        code: "new URL(u).host === 'https';",
      },
      {
        name: "allows: new URL(u).protocol === 'not a scheme';",
        code: "new URL(u).protocol === 'not a scheme';",
      },
      {
        name: "allows: const location = {}; location.protocol === 'http';",
        code: "const location = {}; location.protocol === 'http';",
      },
      {
        name: "allows: switch (x.protocol) { case 'http': break; }",
        code: "switch (x.protocol) { case 'http': break; }",
      },
      {
        name: "allows: switch (location.protocol) { default: break; case 'http:': }",
        code: "switch (location.protocol) { default: break; case 'http:': }",
      },
      {
        name: "allows: ['http'].includes(x.protocol);",
        code: "['http'].includes(x.protocol);",
      },
      {
        name: 'allows: list.includes(location.protocol);',
        code: 'list.includes(location.protocol);',
      },
      {
        name: "allows: new Map(['http']).has(location.protocol);",
        code: "new Map(['http']).has(location.protocol);",
      },
      {
        name: "allows: ['http'].join(location.protocol);",
        code: "['http'].join(location.protocol);",
      },
      {
        name: 'allows: includes(location.protocol);',
        code: 'includes(location.protocol);',
      },
      { name: "allows: ['http'].includes();", code: "['http'].includes();" },
      {
        name: "allows: window.other.protocol === 'http';",
        code: "window.other.protocol === 'http';",
      },
      {
        name: "allows: [, 'https:'].includes(location.protocol);",
        code: "[, 'https:'].includes(location.protocol);",
      },
      {
        name: "allows: class URL {} new URL(u).protocol === 'http';",
        code: "class URL {} new URL(u).protocol === 'http';",
      },
    ],
    invalid: [
      {
        name: "reports: const u = new URL(x); ['http:', 'https'].includes(u.protocol);",
        code: "const u = new URL(x); ['http:', 'https'].includes(u.protocol);",
        output:
          "const u = new URL(x); ['http:', 'https:'].includes(u.protocol);",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: const u = new URL(x); switch (u['protocol']) { case 'HTTPS:': break; }",
        code: "const u = new URL(x); switch (u['protocol']) { case 'HTTPS:': break; }",
        output:
          "const u = new URL(x); switch (u['protocol']) { case 'https:': break; }",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: import {URL as NodeURL} from 'url'; const u = new NodeURL(x); u.protocol === 'https';",
        code: "import {URL as NodeURL} from 'url'; const u = new NodeURL(x); u.protocol === 'https';",
        output:
          "import {URL as NodeURL} from 'url'; const u = new NodeURL(x); u.protocol === 'https:';",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: new URL(u).protocol === 'https';",
        code: "new URL(u).protocol === 'https';",
        output: "new URL(u).protocol === 'https:';",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: 'HTTP:' !== location.protocol;",
        code: "'HTTP:' !== location.protocol;",
        output: "'http:' !== location.protocol;",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: window.location.protocol == 'file';",
        code: "window.location.protocol == 'file';",
        output: "window.location.protocol == 'file:';",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: document['location'].protocol === 'http';",
        code: "document['location'].protocol === 'http';",
        output: "document['location'].protocol === 'http:';",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: const u = new URL(s); u?.protocol === 'ws';",
        code: "const u = new URL(s); u?.protocol === 'ws';",
        output: "const u = new URL(s); u?.protocol === 'ws:';",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: function f(u: URL) { return u['protocol'] === 'ftp'; }",
        code: "function f(u: URL) { return u['protocol'] === 'ftp'; }",
        output: "function f(u: URL) { return u['protocol'] === 'ftp:'; }",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: switch (location.protocol) { case 'http': break; }",
        code: "switch (location.protocol) { case 'http': break; }",
        output: "switch (location.protocol) { case 'http:': break; }",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: ['http', 'https:'].includes(location.protocol);",
        code: "['http', 'https:'].includes(location.protocol);",
        output: "['http:', 'https:'].includes(location.protocol);",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: new Set(['http']).has(location.protocol);",
        code: "new Set(['http']).has(location.protocol);",
        output: "new Set(['http:']).has(location.protocol);",
        errors: [{ messageId: 'protocol' }],
      },
      {
        name: "reports: ['http'].indexOf(globalThis.location.protocol);",
        code: "['http'].indexOf(globalThis.location.protocol);",
        output: "['http:'].indexOf(globalThis.location.protocol);",
        errors: [{ messageId: 'protocol' }],
      },
    ],
  },
);

const typedTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

typedTester.run(
  'no-invalid-url-protocol-comparison (typed)',
  noInvalidUrlProtocolComparison,
  {
    valid: [],
    invalid: [
      {
        name: "reports: declare function make(): URL; const u = make(); u.protocol === 'http';",
        code: "declare function make(): URL; const u = make(); u.protocol === 'http';",
        filename: 'file.ts',
        output:
          "declare function make(): URL; const u = make(); u.protocol === 'http:';",
        errors: [{ messageId: 'protocol' }],
      },
    ],
  },
);

ruleTester.run(
  'no-invalid-url-protocol-comparison (edges)',
  noInvalidUrlProtocolComparison,
  {
    valid: [
      {
        name: 'leaves URL imported from another module',
        code: 'declare const u: import("whatwg").URL; u.protocol === \'HTTP\';',
      },
      {
        name: 'leaves another export of url',
        code: 'declare const u: import("url").Url; u.protocol === \'HTTP\';',
      },
      {
        name: 'leaves the whole url module type',
        code: 'declare const u: typeof import("url"); u.protocol === \'HTTP\';',
      },
      {
        name: 'leaves a local interface named URL',
        code: "interface URL { protocol: string } declare const u: URL; u.protocol === 'HTTP';",
      },
      {
        name: 'leaves a keyword annotation',
        code: "declare const u: string; u.protocol === 'HTTP';",
      },
      {
        name: 'leaves an annotation of only null',
        code: "declare const u: null; u.protocol === 'HTTP';",
      },
      {
        name: 'leaves a qualified type name',
        code: "declare const u: a.URL; u.protocol === 'HTTP';",
      },
      {
        name: 'allows an optional read of a URL or undefined',
        code: "function f(u: URL | undefined) { return u?.protocol === 'HTTP'; }",
      },
      {
        name: 'allows an optional read of a URL or null',
        code: "function f(u: URL | null) { return u?.protocol === 'HTTP'; }",
      },
      {
        name: 'leaves an optional read of a union with another type',
        code: "function f(u: URL | string) { return u?.protocol === 'HTTP'; }",
      },
      {
        name: 'leaves an assertion to another type',
        code: "(x as Foo).protocol === 'HTTP';",
      },
      {
        name: 'leaves a constructor reached through a member',
        code: "new a.URL(x).protocol === 'HTTP';",
      },
      {
        name: 'leaves a computed non-string method',
        code: "['HTTP'][0](location.protocol);",
      },
      {
        name: 'leaves a search with extra arguments',
        code: "['HTTP'].includes(location.protocol, 0, 1);",
      },
    ],
    invalid: [
      {
        name: 'skips null and undefined in an annotation',
        code: "declare const u: URL | null | undefined; u.protocol === 'HTTP';",
        errors: [{ messageId: 'protocol' }],
        output:
          "declare const u: URL | null | undefined; u.protocol === 'http:';",
      },
      {
        name: 'stops on a self-referencing alias',
        code: "type A = A | URL; declare const u: A; u.protocol === 'HTTP';",
        errors: [{ messageId: 'protocol' }],
        output: "type A = A | URL; declare const u: A; u.protocol === 'http:';",
      },
      {
        name: 'follows a local alias',
        code: "type A = URL; declare const u: A; u.protocol === 'HTTP';",
        errors: [{ messageId: 'protocol' }],
        output: "type A = URL; declare const u: A; u.protocol === 'http:';",
      },
      {
        name: 'reads import("url").URL',
        code: 'declare const u: import("url").URL; u.protocol === \'HTTP\';',
        errors: [{ messageId: 'protocol' }],
        output: 'declare const u: import("url").URL; u.protocol === \'http:\';',
      },
      {
        name: 'reads an imported URL type',
        code: "import { URL } from 'node:url'; declare const u: URL; u.protocol === 'HTTP';",
        errors: [{ messageId: 'protocol' }],
        output:
          "import { URL } from 'node:url'; declare const u: URL; u.protocol === 'http:';",
      },
      {
        name: 'trusts an assertion to URL',
        code: "(x as URL).protocol === 'HTTP';",
        errors: [{ messageId: 'protocol' }],
        output: "(x as URL).protocol === 'http:';",
      },
      {
        name: 'reads both branches of a conditional',
        code: "(c ? new URL(a) : location).protocol === 'HTTP';",
        errors: [{ messageId: 'protocol' }],
        output: "(c ? new URL(a) : location).protocol === 'http:';",
      },
      {
        name: 'reads the last expression of a sequence',
        code: "(x, location).protocol === 'HTTP';",
        errors: [{ messageId: 'protocol' }],
        output: "(x, location).protocol === 'http:';",
      },
    ],
  },
);
