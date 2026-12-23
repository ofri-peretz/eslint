/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noOverwrittenElement } from './no-overwritten-element';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-overwritten-element', noOverwrittenElement, {
  valid: [
    {
      // @found real-source scan (adoption-campaign l781)
      name: 'FP: private and public names are two fields',
      code: 'class C { m() { this.#q.a = 1; this.q.a = 2; } }',
    },
    {
      // @found real-source scan (adoption-campaign l781)
      name: 'FP: private and public names under an index',
      code: 'class C { m() { this.#q[0] = 1; this.q[0] = 2; } }',
    },
    {
      // @found reasoned from the private-name case above
      name: 'FP: set on a private and a public map',
      code: 'class C { m(k, v) { this.#q.set(k, v); this.q.set(k, v); } }',
    },
    {
      name: 'private and public property of another object',
      code: 'class C { m(o) { o.#q = 1; o.q = 2; } }',
    },
    {
      name: 'reset to an empty value, then refilled from a getter',
      code: 'scope.commandPage = []; scope.commandPage = getCommands(page);',
    },
    {
      name: 'reset to an empty object, then refilled',
      code: 'state.cache = {}; state.cache = load();',
    },
    {
      name: 'the second write reads this through a nested path',
      code: 'class C { m() { this.cache[a] = 1; this.cache[a] = this.cache[b]; } }',
    },
    {
      name: 'a direct member of this: setters may react to each write',
      code: 'class C { m(v) { this.x = null; this.x = v; } }',
    },
    {
      name: 'a direct member of this written with literals',
      code: 'class C { m() { this.state = 1; this.state = 2; } }',
    },
    {
      name: 'the second write reads this',
      code: 'this.a = 1; this.a = this.b;',
    },
    { name: 'a call as the root', code: 'f().x = 1; f().x = 2;' },
    { name: 'set on a call result', code: 'f().set(k, 1); f().set(k, 2);' },
    {
      name: 'set with a member-expression key',
      code: 'm.set(a.b, 1); m.set(a.b, 2);',
    },
    { name: 'different indexes', code: 'a[0] = x; a[1] = y;' },
    { name: 'different properties', code: 'o.a = 1; o.b = 2;' },
    {
      name: 'the second write reads the first',
      code: 'a[i] = x; a[i] = a[i] + 1;',
    },
    {
      name: 'a statement in between',
      code: 'a[i] = x; use(a); a[i] = y;',
    },
    { name: 'a call in the key', code: 'a[k()] = x; a[k()] = y;' },
    {
      name: 'a computed key that is not plain',
      code: 'a[i + 1] = x; a[i + 1] = y;',
    },
    {
      name: 'the first value moves the index',
      code: 'a[i] = i++; a[i] = 0;',
    },
    { name: 'a compound update', code: 'a[i] = 1; a[i] += 2;' },
    { name: 'different map keys', code: "m.set('a', 1); m.set('b', 2);" },
    {
      name: 'the second set reads the map',
      code: "m.set('a', 1); m.set('a', m.get('a') + 1);",
    },
    { name: 'a plain variable', code: 'let x; x = 1; x = 2;' },
    {
      name: 'canvas style fallback: an invalid value keeps the first write',
      code: "ctx.fillStyle = '#000'; ctx.fillStyle = css;",
    },
    {
      name: 'canvas stroke style fallback',
      code: "this.ctx.strokeStyle = '#000'; this.ctx.strokeStyle = css;",
    },
    {
      name: 'a style toggled to force a reflow',
      code: "el.style.display = 'none'; el.style.display = 'block';",
    },
    {
      name: 'a hash written twice to force hashchange',
      code: "location.hash = '-'; location.hash = 'x';",
    },
    {
      name: 'the same through window.location',
      code: "window.location.hash = '-'; window.location.hash = 'x';",
    },
  ],
  invalid: [
    {
      name: 'the same private field written twice',
      code: 'class C { m() { this.#q.a = 1; this.#q.a = 2; } }',
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'set on the same private map twice',
      code: 'class C { m(k, v) { this.#q.set(k, v); this.#q.set(k, v); } }',
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'the raw value is replaced by its decoded form',
      code: 'item.referrer = a; item.referrer = decode(a);',
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'the same style value twice',
      code: "el.style.display = 'none'; el.style.display = 'none';",
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'the same hash twice',
      code: "location.hash = 'x'; location.hash = 'x';",
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'two literal canvas colors: neither can be rejected',
      code: "ctx.fillStyle = 'red'; ctx.fillStyle = 'blue';",
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'hash on something other than location',
      code: "file.hash = 'a'; file.hash = 'b';",
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'the style object itself replaced',
      code: 'el.style = a; el.style = b;',
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'in a static block',
      code: 'class C { static { C.a = 1; C.a = 2; } }',
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'the same index twice',
      code: 'a[i] = x;\na[i] = y;',
      errors: [
        {
          messageId: 'overwritten',
          data: { target: 'a[i]', line: 1 },
          line: 2,
        },
      ],
    },
    {
      name: 'the same property twice',
      code: "function f(opts) { opts.mode = 'a'; opts.mode = 'b'; }",
      errors: [
        { messageId: 'overwritten', data: { target: 'opts.mode', line: 1 } },
      ],
    },
    {
      name: 'a this path',
      code: 'class C { m() { this.cache[key] = 1; this.cache[key] = 2; } }',
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'map.set with the same key',
      code: "headers.set('accept', a); headers.set('accept', b);",
      errors: [
        {
          messageId: 'overwritten',
          data: { target: "headers.set('accept')", line: 1 },
        },
      ],
    },
    {
      name: 'inside a switch case',
      code: 'switch (k) { case 1: a[0] = 1; a[0] = 2; }',
      errors: [{ messageId: 'overwritten' }],
    },
    {
      name: 'a computed string key matches a dotted one only by text',
      code: "o['x'] = 1; o['x'] = 2;",
      errors: [{ messageId: 'overwritten' }],
    },
  ],
});
