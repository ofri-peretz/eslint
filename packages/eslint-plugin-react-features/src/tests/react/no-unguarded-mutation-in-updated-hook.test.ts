/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnguardedMutationInUpdatedHook } from '../../rules/react/no-unguarded-mutation-in-updated-hook';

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

const H =
  "import { ref, reactive, onUpdated, defineComponent } from 'vue';\nconst n = ref(0);\nconst s = reactive({ total: 0 });\n";
const hook = (body: string) => `onUpdated(() => { ${body} });`;

ruleTester.run(
  'no-unguarded-mutation-in-updated-hook',
  noUnguardedMutationInUpdatedHook,
  {
    valid: [
      {
        name: 'accepts a write under an if',
        code: H + hook('if (n.value < 3) n.value++;'),
      },
      {
        name: 'accepts a write in a ternary branch',
        code: H + hook('x ? n.value++ : 0;'),
      },
      {
        name: 'accepts a write on the right of &&',
        code: H + hook('x && n.value++;'),
      },
      {
        name: 'accepts a write after an early return',
        code: H + hook('if (done) return; n.value++;'),
      },
      {
        name: 'accepts a write after a guard block that throws',
        code: H + hook('if (done) { log(); throw e; } n.value++;'),
      },
      {
        name: 'accepts a write after a continue guard in a loop',
        code: H + hook('for (;;) { if (x) continue; n.value++; }'),
      },
      {
        name: 'accepts a write after a break guard in a loop',
        code: H + hook('for (;;) { if (x) break; n.value++; }'),
      },
      { name: 'accepts a stable value', code: H + hook('n.value = 3;') },
      {
        name: 'accepts writing the value back to itself',
        code: H + hook('n.value = n.value;'),
      },
      {
        name: 'accepts a callback that only reads a clock later',
        code: H + hook('s.total = () => Date.now();'),
      },
      {
        name: 'accepts a shadowed Math',
        code:
          H +
          'const Math = { random: () => 1 };\n' +
          hook('n.value = Math.random();'),
      },
      {
        name: 'accepts a write inside a nested function',
        code: H + hook('later(() => { n.value++; });'),
      },
      { name: 'accepts a write outside the hook', code: H + 'n.value++;' },
      {
        name: 'accepts a write in an ordinary function',
        code: H + 'function f() { n.value++; }',
      },
      {
        name: 'accepts mutating a plain object',
        code: H + 'const o = { a: 0 };\n' + hook('o.a++;'),
      },
      {
        name: 'accepts mutating a parameter',
        code: H + 'onUpdated((o) => { o.a++; });',
      },
      {
        name: 'accepts a property other than value on a ref',
        code: H + hook('n.other++;'),
      },
      {
        name: 'accepts a nested property, one level only',
        code: H + hook('s.a.b++;'),
      },
      { name: 'accepts a computed property', code: H + hook('s[k]++;') },
      {
        name: 'accepts a plain variable',
        code: H + 'let i = 0;\n' + hook('i++;'),
      },
      {
        name: 'accepts mutating an undeclared object',
        code: H + hook('window.count++;'),
      },
      {
        name: 'accepts mutating state from an unrelated factory',
        code: H + 'const o = make();\n' + hook('o.a++;'),
      },
      { name: 'ignores a hook it cannot see', code: H + 'onUpdated(handler);' },
      {
        name: 'accepts a method call on another object',
        code: H + hook('n.value = items.at(0);'),
      },
      { name: 'ignores onUpdated with no argument', code: H + 'onUpdated();' },
      {
        name: 'ignores onUpdated from another module',
        code:
          H + "import { onUpdated as u } from './x';\nu(() => { n.value++; });",
      },
      {
        name: 'ignores an updated key on an unrelated object',
        code: H + 'const o = { updated() { n.value++; } };',
      },
      {
        name: 'ignores an updated key in an unrelated call',
        code: H + 'make({ updated() { n.value++; } });',
      },
      {
        name: 'ignores another option of a component',
        code: H + 'export default { mounted() { n.value++; } };',
      },
      {
        name: 'ignores an updated key in a destructuring pattern',
        code: H + 'const { updated } = options;',
      },
    ],
    invalid: [
      {
        name: 'reports state written as a string subscript',
        code: H + hook("s['total'] += 1;"),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports an increment in onUpdated',
        code: H + hook('n.value++;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a compound assignment to reactive state',
        code: H + hook('s.total += 1;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a self-referencing assignment',
        code: H + hook('n.value = n.value + 1;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a timestamp',
        code: H + hook('s.total = Date.now();'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a random value inside an array',
        code: H + hook('n.value = [1, , Math.random()];'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a performance clock',
        code: H + hook('n.value = performance.now();'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports an increment on the right-hand side',
        code: H + hook('s.total = i++;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a compound assignment on the right-hand side',
        code: H + hook('s.total = (i += 1);'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a write in an if test, which always runs',
        code: H + hook('if (n.value++) {}'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a write on the left of &&',
        code: H + hook('n.value++ && x;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a write after an if that does not return',
        code: H + hook('if (x) { log(); } n.value++;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a write after an empty if',
        code: H + hook('if (x) {} n.value++;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports a write after an if with an else',
        code: H + hook('if (x) return; else log(); n.value++;'),
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'follows a hook declared as a function',
        code: H + 'function h() { n.value++; }\nonUpdated(h);',
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'follows a hook held in a variable',
        code: H + 'const h = () => { n.value++; };\nonUpdated(h);',
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: 'reports the updated option of a default export',
        code: H + 'export default { updated() { n.value++; } };',
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
      {
        name: "reports a quoted 'updated' option in defineComponent",
        code: H + "defineComponent({ 'updated': function () { n.value++; } });",
        errors: [{ messageId: 'unguardedMutation' as const }],
      },
    ],
  },
);
