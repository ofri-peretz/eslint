import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferClasslistToggle } from '../rules/prefer-classlist-toggle';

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

ruleTester.run('prefer-classlist-toggle', preferClasslistToggle, {
  valid: [
    { name: 'toggle already', code: 'el.classList.toggle("on", flag);' },
    {
      name: 'different elements',
      code: 'if (a) x.classList.add("on"); else y.classList.remove("on");',
    },
    {
      name: 'different classes',
      code: 'if (a) el.classList.add("on"); else el.classList.remove("off");',
    },
    {
      name: 'both add',
      code: 'if (a) el.classList.add("on"); else el.classList.add("off");',
    },
    { name: 'no else', code: 'if (a) el.classList.add("on");' },
    {
      name: 'two classes',
      code: 'if (a) el.classList.add("a", "b"); else el.classList.remove("a", "b");',
    },
    {
      name: 'extra statement',
      code: 'if (a) { el.classList.add("on"); log(); } else el.classList.remove("on");',
    },
    {
      name: 'call receiver may have side effects',
      code: 'if (a) get().classList.add("on"); else get().classList.remove("on");',
    },
    {
      name: 'not classList',
      code: 'if (a) el.tags.add("on"); else el.tags.remove("on");',
    },
    {
      name: 'computed class expression',
      code: 'if (a) el.classList.add(next()); else el.classList.remove(next());',
    },
    {
      name: 'optional call',
      code: 'if (a) el.classList.add?.("on"); else el.classList.remove?.("on");',
    },
    {
      name: 'same method in the computed form',
      code: 'el.classList[a ? "add" : "add"]("x");',
    },
    {
      name: 'optional classList call',
      code: 'if (a) el.classList?.add("on"); else el.classList?.remove("on");',
    },
    {
      name: 'nested block',
      code: 'if (a) {{ el.classList.add("on"); }} else el.classList.remove("on");',
    },
  ],
  invalid: [
    {
      name: 'string subscripts',
      code: 'if (on) el["classList"]["add"]("open"); else el["classList"]["remove"]("open");',
      output: 'el["classList"].toggle("open", !!on);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'if else add first',
      code: 'if (on) el.classList.add("open"); else el.classList.remove("open");',
      output: 'el.classList.toggle("open", !!on);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'if else remove first negates',
      code: 'if (on) el.classList.remove("open"); else el.classList.add("open");',
      output: 'el.classList.toggle("open", !on);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'blocks',
      code: 'if (on) { el.classList.add(cls); } else { el.classList.remove(cls); }',
      output: 'el.classList.toggle(cls, !!on);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'compound test is parenthesized when negated',
      code: 'if (a && b) el.classList.remove("x"); else el.classList.add("x");',
      output: 'el.classList.toggle("x", !(a && b));',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'member receiver',
      code: 'if (ok) this.node.classList.add("a"); else this.node.classList.remove("a");',
      output: 'this.node.classList.toggle("a", !!ok);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'ternary statement',
      code: 'ok ? el.classList.add("a") : el.classList.remove("a");',
      output: 'el.classList.toggle("a", !!ok);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'comment blocks the fix',
      code: 'if (ok) el.classList.add("a"); // x\nelse el.classList.remove("a");',
      output: null,
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'conditional used as a value has no fix',
      code: 'const r = a ? el.classList.add("on") : el.classList.remove("on");',
      output: null,
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'computed method name',
      code: 'el.classList[a > b ? "add" : "remove"]("x");',
      output: 'el.classList.toggle("x", a > b);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'computed method result used',
      code: 'const r = el.classList[a ? "add" : "remove"]("x");',
      output: null,
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'contains repeats the condition',
      code: 'if (el.classList.contains("x")) el.classList.remove("x"); else el.classList.add("x");',
      output: 'el.classList.toggle("x");',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'asserted receiver keeps parentheses',
      code: 'if (a === 1) (el as Element).classList.add("x"); else (el as Element).classList.remove("x");',
      output: '(el as Element).classList.toggle("x", a === 1);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'optional element',
      code: 'if (a > 0) el?.classList.add("x"); else el?.classList.remove("x");',
      output: 'el?.classList.toggle("x", a > 0);',
      errors: [{ messageId: 'preferToggle' }],
    },
  ],
});

ruleTester.run('prefer-classlist-toggle (branches)', preferClasslistToggle, {
  valid: [
    {
      name: 'interpolated class names are not proven equal',
      code: 'if (c) el.classList.add(`a${x}`); else el.classList.remove(`a${x}`);',
    },
    {
      name: 'different number literals',
      code: 'if (c) el.classList.add(1); else el.classList.remove(2);',
    },
    {
      name: 'a literal against an identifier',
      code: 'if (c) el.classList.add(1); else el.classList.remove(one);',
    },
    {
      name: 'different owners',
      code: 'if (c) a.el.classList.add("a"); else b.el.classList.remove("a");',
    },
    {
      name: 'different computed indexes',
      code: 'if (c) els[i].classList.add("a"); else els[j].classList.remove("a");',
    },
    {
      name: 'computed against plain member',
      code: 'if (c) els[i].classList.add("a"); else els.i.classList.remove("a");',
    },
    {
      name: 'subscript call with two arguments',
      code: 'el.classList[c ? "add" : "remove"]("a", "b");',
    },
    {
      name: 'subscript read without a call',
      code: 'const m = el.classList[c ? "add" : "remove"];',
    },
    {
      name: 'subscript call on something else',
      code: 'el.list[c ? "add" : "remove"]("a");',
    },
    {
      name: 'subscript remove paired with another method',
      code: 'el.classList[c ? "remove" : "item"]("a");',
    },
  ],
  invalid: [
    {
      name: 'a template class name equals a string',
      code: 'if (c) el.classList.add(`a`); else el.classList.remove("a");',
      output: 'el.classList.toggle(`a`, !!c);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'number literal class',
      code: 'if (c) el.classList.add(1); else el.classList.remove(1);',
      output: 'el.classList.toggle(1, !!c);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'computed index',
      code: 'if (c) els[i].classList.add("a"); else els[i].classList.remove("a");',
      output: 'els[i].classList.toggle("a", !!c);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'private field owner',
      code: 'class A { #el; f() { if (c) this.#el.classList.add("a"); else this.#el.classList.remove("a"); } }',
      output: 'class A { #el; f() { this.#el.classList.toggle("a", !!c); } }',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'negation is already boolean',
      code: 'if (!x) el.classList.add("a"); else el.classList.remove("a");',
      output: 'el.classList.toggle("a", !x);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'comparisons joined by &&',
      code: 'if (a === 1 && b > 2) el.classList.add("a"); else el.classList.remove("a");',
      output: 'el.classList.toggle("a", a === 1 && b > 2);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'a mixed && is coerced',
      code: 'if (a === 1 && b) el.classList.add("a"); else el.classList.remove("a");',
      output: 'el.classList.toggle("a", !!(a === 1 && b));',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'removing on a negation',
      code: 'if (!x) el.classList.remove("a"); else el.classList.add("a");',
      output: 'el.classList.toggle("a", !!x);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'removing on a negated comparison',
      code: 'if (!(a === b)) el.classList.remove("a"); else el.classList.add("a");',
      output: 'el.classList.toggle("a", a === b);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'removing on a plain value',
      code: 'if (x) el.classList.remove("a"); else el.classList.add("a");',
      output: 'el.classList.toggle("a", !x);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'a negated contains only flips',
      code: 'if (!el.classList.contains("a")) el.classList.add("a"); else el.classList.remove("a");',
      output: 'el.classList.toggle("a");',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'a parenthesised receiver at the start of the file',
      code: 'if (c) (el as E).classList.add("a"); else (el as E).classList.remove("a");',
      output: '(el as E).classList.toggle("a", !!c);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'a parenthesised receiver after a semicolon',
      code: 'go();\nif (c) (el as E).classList.add("a"); else (el as E).classList.remove("a");',
      output: 'go();\n(el as E).classList.toggle("a", !!c);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'a parenthesised receiver after a brace',
      code: '{ if (c) (el as E).classList.add("a"); else (el as E).classList.remove("a"); }',
      output: '{ (el as E).classList.toggle("a", !!c); }',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'a parenthesised receiver that could join the previous line',
      code: 'go()\nif (c) (el as E).classList.add("a"); else (el as E).classList.remove("a");',
      output: null,
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'optional subscript call',
      code: 'el?.classList[c ? "add" : "remove"]("a");',
      output: 'el?.classList.toggle("a", !!c);',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'subscript on contains only flips',
      code: 'el.classList[el.classList.contains("a") ? "remove" : "add"]("a");',
      output: 'el.classList.toggle("a");',
      errors: [{ messageId: 'preferToggle' }],
    },
    {
      name: 'subscript call with a trailing comma',
      code: 'el.classList[c ? "add" : "remove"]("a",);',
      output: 'el.classList.toggle("a", !!c);',
      errors: [{ messageId: 'preferToggle' }],
    },
  ],
});
