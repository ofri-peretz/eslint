/**
 * Tests for consistent-function-scoping rule
 * Move function definitions to the highest possible scope
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { consistentFunctionScoping } from '../../rules/maintainability/consistent-function-scoping';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('consistent-function-scoping', () => {
  describe('valid cases', () => {
    ruleTester.run(
      'allow properly scoped functions',
      consistentFunctionScoping,
      {
        valid: [
          {
            /*
             * Control for the module-const case below: a helper capturing a
             * binding local to the enclosing FUNCTION is a genuine closure and
             * must stay silent. burgee packages/flagstaff/src/table.ts:147 is
             * exactly this shape — `plain` is local to `tableComponent()`.
             */
            name: 'a helper capturing an enclosing function local is not movable',
            code: `function outerFn(seed) {
  const local = seed * 2;
  const helper = (v) => v + local;
  return helper(1);
}`,
          },

          {
            /*
             * A class BODY rebinds `this` — that is the case in `invalid` below.
             * A heritage clause does not: `extends this.Base` is evaluated in
             * the enclosing scope, so the arrow does capture `this` and moving
             * it to module scope would extend a different object.
             */
            name: 'a class heritage clause captures the enclosing this',
            code: `class Host {
              m() {
                const helper = () => class Inner extends this.Base {};
                return helper();
              }
            }`,
          },
          {
            // Same reasoning, other half: a COMPUTED member key is evaluated
            // with the enclosing `this`, while the body it sits in is not.
            name: 'a computed class member key captures the enclosing this',
            code: `class Host {
              m() {
                const helper = () => class Inner { [this.key]() {} };
                return helper();
              }
            }`,
          },
          {
            // The control for the parameter fix below: a default VALUE is
            // evaluated in the enclosing scope and really is a capture.
            name: 'a parameter default value still counts as a capture',
            code: `function outer() {
              const fallback = 1;
              function inner(v = fallback) { return v; }
              return inner();
            }`,
          },
          /*
           * A sibling function declaration is a binding too. `scopeStack` was fed
           * only by the `VariableDeclaration` visitor and by function params, so a
           * `function` declared next door bound nothing as far as this rule was
           * concerned — while the same helper written `const helper = () => …` was
           * tracked. Identical semantics, opposite verdicts, decided purely by
           * declaration syntax.
           *
           * The report then asserted "doesn't capture outer variables" about code
           * where ESLint's own scope manager resolves the reference to the enclosing
           * function, and the suggested move does not compile (TS2304: Cannot find
           * name 'hasAnyFlag') — nor can `hasAnyFlag` follow it out, since it reads
           * `flags`. Upstream eslint-plugin-unicorn, which the report links to,
           * deliberately exempts this shape.
           *
           * burgee packages/burgee/src/yargs-parser.ts:728
           */
          {
            name: 'a nested function capturing a sibling function declaration',
            code: `function parse(flags) {
              function hasAnyFlag(key) {
                return Object.keys(flags).some((k) => k === key);
              }
              function hasFlagsMatching(arg, ...patterns) {
                const toCheck = [].concat(...patterns);
                return toCheck.some((p) => {
                  const match = p.exec(arg);
                  return match && hasAnyFlag(match[1]);
                });
              }
              return hasFlagsMatching;
            }`,
          },
          {
            // Function declarations hoist, so the capture holds even when the
            // sibling is declared after the function that calls it.
            name: 'a nested function capturing a hoisted sibling declared later',
            code: `function parse(flags) {
              function first(key) { return second(key); }
              function second(key) { return Object.keys(flags).includes(key); }
              return first;
            }`,
          },
          /*
           * A destructured binding is still a binding. The scope tracker recorded
           * only `decl.id.type === 'Identifier'`, so every ObjectPattern and
           * ArrayPattern was invisible and a nested function that captured one
           * looked as though it captured nothing. The message then asserted
           * "doesn't capture outer variables" about code where ESLint's own scope
           * manager resolves the reference to the enclosing function, and the
           * suggested move does not compile (TS2304: Cannot find name 'out').
           *
           * burgee packages/burgee/src/commander/command.ts:1753
           */
          {
            name: 'a nested arrow capturing a destructured const',
            code: `
            function prepare(opts) {
              const { out } = opts;
              const sink = {};
              if (out) sink.write = (s) => out.write(s);
              return sink;
            }
          `,
          },
          {
            name: 'a nested arrow capturing an array-destructured const',
            code: `
            function prepare(pair) {
              const [first] = pair;
              return () => first;
            }
          `,
          },
          {
            name: 'a nested arrow capturing past a hole in an array pattern',
            code: `
            function prepare(pair) {
              const [, second] = pair;
              return () => second;
            }
          `,
          },
          {
            name: 'a nested arrow capturing a destructured parameter',
            code: `
            function prepare({ out }) {
              return (s) => out.write(s);
            }
          `,
          },
          {
            name: 'a nested arrow capturing a parameter with a default',
            code: `
            function prepare(prefix = '> ') {
              return (s) => prefix + s;
            }
          `,
          },
          {
            name: 'a nested arrow capturing a rest parameter',
            code: `
            function prepare(...args) {
              return () => args.length;
            }
          `,
          },
          {
            name: 'a nested arrow capturing a destructured rest binding',
            code: `
            function prepare(opts) {
              const { first, ...rest } = opts;
              void first;
              return () => rest;
            }
          `,
          },
          {
            name: 'a nested arrow capturing a constructor parameter property',
            code: `
            class C {
              handler;
              constructor(private prefix: string) {
                this.handler = (s) => prefix + s;
              }
            }
          `,
          },
          /*
           * An arrow captures `this` lexically. Moving it to module scope makes
           * `this` undefined — TS2532 under --strict, a TypeError at runtime.
           * The rule already exempts MethodDefinition/PropertyDefinition with the
           * comment "bound to the instance and cannot be moved to module scope",
           * but that exemption never reached an arrow nested INSIDE a method.
           *
           * burgee packages/burgee/src/commander/command.ts:1509
           */
          {
            name: 'an arrow inside a method that captures this',
            code: `
            class C {
              setChoices(values) {
                this.choices = values;
                this.parseArg = (arg) => {
                  if (!this.choices.includes(arg)) throw new Error('bad');
                  return arg;
                };
              }
            }
          `,
          },
          // Module-level function (already at top scope)
          {
            name: 'the same helper at module scope',
            code: `
            function helper() {
              return 'value';
            }
          `,
          },
          // Module-level arrow function
          {
            name: 'an arrow bound at module scope has nowhere higher to go',
            code: `
            const helper = () => 'value';
          `,
          },
          // Function that captures outer variable
          {
            code: `
            function outer() {
              const message = 'hello';
              function inner() {
                return message;
              }
              return inner();
            }
          `,
          },
          // Arrow function capturing outer variable
          {
            code: `
            function outer() {
              const count = 0;
              const increment = () => count + 1;
              return increment();
            }
          `,
          },
          // Exported function
          {
            code: `
            export function helper() {
              return 'value';
            }
          `,
          },
          // Export default function
          {
            code: `
            export default function helper() {
              return 'value';
            }
          `,
          },
          // Arrow function that doesn't capture but checkArrowFunctions is false
          {
            code: `
            function outer() {
              const helper = () => 'value';
              return helper();
            }
          `,
            options: [{ checkArrowFunctions: false }],
          },
          // Class method — bound to instance, cannot be hoisted to module scope.
          {
            code: `
            class Foo {
              bar() {
                return 'value';
              }
            }
          `,
          },
          // Class field arrow initializer — bound to instance.
          {
            code: `
            class Foo {
              bar = () => 'value';
            }
          `,
          },
          // Array.prototype.map callback — inline by design.
          {
            code: `
            function outer(arr) {
              return arr.map(x => x + 1);
            }
          `,
          },
          // Array.prototype.reduce callback.
          {
            code: `
            function outer(arr) {
              return arr.reduce((a, b) => a + b, 0);
            }
          `,
          },
          // Array.prototype.forEach callback.
          {
            code: `
            function outer(arr) {
              arr.forEach(x => log(x));
            }
          `,
          },
          // Array.prototype.sort comparator.
          {
            code: `
            function outer(arr) {
              return arr.sort((a, b) => a - b);
            }
          `,
          },
          // Array.prototype.flatMap callback.
          {
            code: `
            function outer(arr) {
              return arr.flatMap(x => [x, x]);
            }
          `,
          },
          // Promise.then callback.
          {
            code: `
            function outer(p) {
              return p.then(x => x.value);
            }
          `,
          },
          // Promise.catch callback.
          {
            code: `
            function outer(p) {
              return p.catch(e => 'fallback');
            }
          `,
          },
          // Event-emitter .on handler.
          {
            code: `
            function outer(emitter) {
              emitter.on('event', x => handle(x));
            }
          `,
          },
          // addEventListener callback.
          {
            code: `
            function outer(el) {
              el.addEventListener('click', e => onClick(e));
            }
          `,
          },
          // setTimeout callback.
          {
            code: `
            function outer() {
              setTimeout(() => doSomething(), 100);
            }
          `,
          },
          // requestAnimationFrame callback.
          {
            code: `
            function outer() {
              requestAnimationFrame(() => frame());
            }
          `,
          },
          // Promise constructor executor — must stay inline.
          {
            code: `
            function outer() {
              return new Promise((resolve, reject) => resolve(1));
            }
          `,
          },
        ],
        invalid: [
          {
            /*
             * burgee packages/roundel/src/theme.ts:98 — `step` reaches only the
             * module-level `SRGB_MAX`, which is equally in scope at module
             * level, so moving it out compiles and runs unchanged.
             *
             * The Program() visitor deliberately does not register module-level
             * `function` declarations, precisely so a helper reaching only
             * module bindings stays reportable. Module-level `const` was
             * registered anyway by the VariableDeclaration visitor, so the same
             * helper was reported or suppressed purely by how the module
             * binding happened to be spelled.
             */
            name: 'a helper capturing only a module-level const is still movable',
            code: `const SRGB_MAX = 255;
function ansi256(r) {
  const step = (v) => Math.round(v / SRGB_MAX);
  return step(r);
}`,
            errors: [
              {
                messageId: 'inconsistentFunctionScoping',
                suggestions: [
                  {
                    messageId: 'moveToModuleScope',
                    // The suggestion anchors on the arrow, so the TODO lands
                    // after `const step =`. Cosmetic and pre-existing; pinned
                    // here as the behaviour actually is.
                    output: `const SRGB_MAX = 255;
function ansi256(r) {
  const step = // TODO: Move this function to module scope - it doesn't capture outer variables
(v) => Math.round(v / SRGB_MAX);
  return step(r);
}`,
                  },
                ],
              },
            ],
          },
          {
            /*
             * `collectReferences` walked the whole parameter pattern, so the
             * destructured `{ value }` was recorded as a USE of `value`. An
             * outer binding of the same name then made this look captured and
             * the report was withheld — for a function that shadows the outer
             * name and could move to module scope untouched.
             */
            name: 'a destructured parameter shadowing an outer name is still movable',
            code: `function outer() {
              const value = 1;
              function inner({ value }) { return value; }
              return [value, inner];
            }`,
            errors: [
              {
                messageId: 'inconsistentFunctionScoping',
                suggestions: [
                  {
                    messageId: 'moveToModuleScope',
                    output: `function outer() {
              const value = 1;
              // TODO: Move this function to module scope - it doesn't capture outer variables
function inner({ value }) { return value; }
              return [value, inner];
            }`,
                  },
                ],
              },
            ],
          },
          {
            /*
             * The other half of the same walk: a nested `function` — declaration
             * or expression — rebinds `this` dynamically, so its `this` is not
             * the arrow's and the arrow stays movable.
             */
            name: 'an arrow whose only this belongs to a nested function still reports',
            // The nested pair read `seed`, the arrow's own parameter, so they
            // are not movable themselves and only the arrow reports.
            code: `function outer() {
              const helper = (seed) => {
                function decl() { return this ?? seed; }
                const expr = function () { return this ?? seed; };
                return [decl, expr];
              };
              return helper(1);
            }`,
            errors: [
              {
                messageId: 'inconsistentFunctionScoping',
                suggestions: [
                  {
                    messageId: 'moveToModuleScope',
                    output: `function outer() {
              const helper = // TODO: Move this function to module scope - it doesn't capture outer variables
(seed) => {
                function decl() { return this ?? seed; }
                const expr = function () { return this ?? seed; };
                return [decl, expr];
              };
              return helper(1);
            }`,
                  },
                ],
              },
            ],
          },
          {
            /*
             * A class body rebinds `this`, so the arrow around it does NOT capture
             * `this` lexically and remains movable — the walk must step over the
             * class rather than treat its `this` as the arrow's. A nested
             * `function` declaration is skipped for the same reason: its `this`
             * is dynamic, so hoisting it and calling it with `.call(this)` works.
             */
            name: 'an arrow whose only this belongs to a nested class still reports',
            code: `
            function outer() {
              const helper = () => {
                class Inner {
                  value = this;
                }
                return Inner;
              };
              return helper();
            }
          `,
            errors: [
              {
                messageId: 'inconsistentFunctionScoping',
                suggestions: [
                  {
                    messageId: 'moveToModuleScope',
                    output: `
            function outer() {
              const helper = // TODO: Move this function to module scope - it doesn't capture outer variables
() => {
                class Inner {
                  value = this;
                }
                return Inner;
              };
              return helper();
            }
          `,
                  },
                ],
              },
            ],
          },
          // Function that doesn't capture outer variables
          {
            name: 'an inner function that closes over nothing from its parent',
            code: `
            function outer() {
              function helper() {
                return 'value';
              }
              return helper();
            }
          `,
            errors: [
              {
                messageId: 'inconsistentFunctionScoping',
                suggestions: [
                  {
                    messageId: 'moveToModuleScope',
                    output: `
            function outer() {
              // TODO: Move this function to module scope - it doesn't capture outer variables
function helper() {
                return 'value';
              }
              return helper();
            }
          `,
                  },
                ],
              },
            ],
          },
        ],
      },
    );
  });

  /**
   * Burgee's `help.test.ts` wrote `const noExit = (() => undefined) as unknown
   * as (code: number) => never;` at module scope and the rule told it to move
   * the arrow to module scope. The walk from the function to `Program` stepped
   * over `VariableDeclarator` and `VariableDeclaration` only, so a type
   * assertion between the arrow and its binding — `as`, `satisfies`, `!`,
   * `<T>` — hid the fact that the arrow was already at the top. A type
   * operator changes what TypeScript believes about a value and nothing about
   * where it lives. The consumer's other shape, `defineCommand({ run: () =>
   * 'ok' })`, is the `Property` exemption already on main; it is pinned here
   * because 3.0.3, the version the consumer ran, reported it.
   * See docs/intents/burgee-false-positives/.
   */
  describe('a type assertion does not move a function off module scope (burgee)', () => {
    ruleTester.run(
      'asserted module-scope functions',
      consistentFunctionScoping,
      {
        valid: [
          {
            name: 'FP: a module-scope arrow cast through `as unknown as T`',
            // @found real-source scan (burgee, ofri-peretz/burgee eslint.config.mjs)
            code: `const noExit = (() => undefined) as unknown as (code: number) => never;`,
          },
          {
            name: 'FP: the same cast on an exported binding',
            // @found real-source scan (burgee, ofri-peretz/burgee eslint.config.mjs)
            code: `export const noExit = (() => undefined) as unknown as (code: number) => never;`,
          },
          {
            name: 'a module-scope arrow checked with `satisfies`',
            code: `const ok = (() => 'ok') satisfies () => string;`,
          },
          {
            name: 'a module-scope arrow behind a non-null assertion',
            code: `const ok = (() => 'ok')!;`,
          },
          {
            name: 'a module-scope arrow in the angle-bracket assertion spelling',
            code: `const ok = <() => string>(() => 'ok');`,
          },
          {
            name: 'a module-scope function EXPRESSION cast the same way',
            code: `const ok = (function () { return 'ok'; }) as unknown as () => string;`,
          },
          {
            name: 'FP: a trivial callback written inline as a property of an argument object, inside a test body (3.0.3 reported it)',
            // @found real-source scan (burgee, ofri-peretz/burgee eslint.config.mjs)
            code: `it('lists commands', () => { const program = defineProgram({ commands: [defineCommand({ name: 'status', run: () => 'ok' })] }); expect(program).toBeDefined(); });`,
          },
        ],
        invalid: [
          {
            name: 'the same cast INSIDE a function still reports — the assertion is not what makes it movable',
            code: `function outer() { const f = (() => 'ok') as unknown as () => string; return f(); }`,
            errors: [
              {
                messageId: 'inconsistentFunctionScoping',
                suggestions: [
                  {
                    messageId: 'moveToModuleScope',
                    output: `function outer() { const f = (// TODO: Move this function to module scope - it doesn't capture outer variables\n() => 'ok') as unknown as () => string; return f(); }`,
                  },
                ],
              },
            ],
          },
          {
            name: 'a satisfies-checked arrow inside a function reports too',
            code: `function outer() { const f = (() => 'ok') satisfies () => string; return f(); }`,
            errors: [
              {
                messageId: 'inconsistentFunctionScoping',
                suggestions: [
                  {
                    messageId: 'moveToModuleScope',
                    output: `function outer() { const f = (// TODO: Move this function to module scope - it doesn't capture outer variables\n() => 'ok') satisfies () => string; return f(); }`,
                  },
                ],
              },
            ],
          },
        ],
      },
    );
  });
  /*
   * ── REGRESSION: already at module scope, told to move to module scope ────────
   * Surfaced by the burgee FP/FN corpus sweep, 2026-09-21.
   * Anchor: burgee packages/burgee/src/yargs-parser.ts:899
   *
   *   const yargsParser = function Parser(args, opts) { ... } as Parser;  // silent
   *   yargsParser.detailed = (args, opts) => parser.parse(args.slice(), opts);
   *                                                        // ^ REPORTED
   *
   * Two lines apart, same scope, same capture set — the verdict turned purely on
   * how the binding was spelled. The walk over BINDING_WRAPPERS stopped at the
   * `AssignmentExpression` and so never reached `Program`, leaving the
   * "already at the top scope" guard unreachable. Same shape as the type-operator
   * bug that guard was extended for; different node type.
   */
  describe('a function already at module scope has nowhere higher to go', () => {
    ruleTester.run(
      'module-scope bindings that are not declarations',
      consistentFunctionScoping,
      {
        valid: [
          {
            name: 'the control: a const-bound arrow at module scope is silent',
            code: 'export const control = (): number => 1;',
          },
          {
            name: 'an arrow assigned to a property at module scope is already at module scope',
            code: 'export const api = {} as { direct?: () => number };\napi.direct = (): number => 1;',
          },
          {
            name: 'the burgee anchor: a function expression attached to a module-scope binding',
            code: 'const parser = {} as { detailed?: (a: string) => string };\nparser.detailed = function detailed(a: string) { return a; };',
          },
          {
            name: 'both arms of a module-scope ternary sit in module scope',
            code: 'declare const flag: boolean;\nexport const pick = flag ? (x: number) => x + 1 : (x: number) => x - 1;',
          },
          {
            name: 'a module-scope logical fallback is chosen between, not moved',
            code: 'declare const preset: ((x: number) => number) | undefined;\nexport const fn = preset || ((x: number) => x);',
          },
        ],
        // No new invalid fixtures. The guard must stay a MODULE-scope guard, and
        // the 51 pre-existing cases in this file already pin that: each is a
        // function nested inside another function, and all still report. Widening
        // BINDING_WRAPPERS could only have loosened those, so they ARE the
        // over-widening fence; a fresh fixture would only restate them.
        invalid: [],
      },
    );
  });

  // FP from the burgee sweep (packages/burgee/src/fig-schema.test.ts:253, where burgee
  // carries a block disable for it): a function nested in an expression at module top
  // level was reported, because the module-scope guard only stepped over binding
  // wrappers and stopped at the ArrayExpression / ObjectExpression. The docs ask for a
  // HIGHER scope, and there is none above the module.
  ruleTester.run(
    'module-scope functions nested in expressions',
    consistentFunctionScoping,
    {
      valid: [
        {
          name: 'an arrow in a module-scope it.each table has no higher scope to move to',
          code: "const spec = { a: 1 };\nconst broken = [['a', () => ({ ...spec, x: 1 }), 'msg']];\ndescribe('d', () => { it.each(broken)('t', () => {}); });",
        },
        {
          name: 'an arrow as a module-scope object property value is already at module scope',
          code: 'export const handlers = { double: (x: number) => x * 2 };',
        },
        {
          name: 'a function expression in a module-scope array is already at module scope',
          code: 'export const steps = [function first() { return 1; }];',
        },
      ],
      invalid: [
        {
          name: 'an arrow in an array literal bound inside a function still reports',
          code: "function build() {\n  const table = [['a', () => 1]];\n  return table.length;\n}",
          errors: [
            {
              messageId: 'inconsistentFunctionScoping',
              suggestions: [
                {
                  messageId: 'moveToModuleScope',
                  output:
                    "function build() {\n  const table = [['a', // TODO: Move this function to module scope - it doesn't capture outer variables\n() => 1]];\n  return table.length;\n}",
                },
              ],
            },
          ],
        },
      ],
    },
  );

  // Fidelity divergences (consistent_function_scoping): capture was decided
  // by NAME, so a helper's own `const factor` read as the outer `factor`, and
  // a type annotation naming the outer function's type was not a use.
  describe('capture is decided by binding', () => {
    ruleTester.run('scope-manager capture', consistentFunctionScoping, {
      valid: [
        {
          name: 'a helper typed with a type the outer function declares',
          code: 'export function outer(n: number) { type Unit = number; function helper(x: Unit) { return x; } return helper(n); }',
        },
        {
          name: 'a helper whose only use of the outer binding is deeply nested',
          code: 'export function outer(k: number) { function helper(x: number) { return { a: { b: { c: { d: { e: { f: { g: { h: { i: { j: [x, k] } } } } } } } } } }; } return helper(1); }',
        },
        {
          name: 'an arrow helper reading the enclosing `arguments`',
          code: 'export function outer() { const helper = () => arguments.length; return helper(); }',
        },
        {
          name: 'a helper using a binding of an enclosing block',
          code: 'export function outer(ok: boolean) { if (ok) { const k = 2; const helper = (x: number) => x * k; return helper(1); } return 0; }',
        },
      ],
      invalid: [
        {
          name: 'a helper declaring its own binding under the outer name',
          code: 'export function outer(factor: number) { function helper(x: number) { const factor = 2; return x * factor; } return helper(factor); }',
          errors: [
            { messageId: 'inconsistentFunctionScoping', suggestions: 1 },
          ],
        },
        {
          name: 'a self-recursive helper that captures nothing else',
          code: 'export function outer() { function helper(n: number): number { return n ? helper(n - 1) : 0; } return helper(3); }',
          errors: [
            { messageId: 'inconsistentFunctionScoping', suggestions: 1 },
          ],
        },
        {
          name: 'a self-recursive arrow helper bound through a type assertion',
          code: 'export function outer() { const helper = ((n: number): number => (n ? helper(n - 1) : 0)) as (n: number) => number; return helper(3); }',
          errors: [
            { messageId: 'inconsistentFunctionScoping', suggestions: 1 },
          ],
        },
        {
          name: 'a named function expression calling itself by its own name',
          code: 'export function outer() { const helper = function walk(n: number): number { return n ? walk(n - 1) : 0; }; return helper(3); }',
          errors: [
            { messageId: 'inconsistentFunctionScoping', suggestions: 1 },
          ],
        },
        {
          name: 'a function helper using its own `this`',
          code: 'export function outer() { function helper(this: { rate: number }, x: number) { return x * this.rate; } return helper.call({ rate: 2 }, 1); }',
          errors: [
            { messageId: 'inconsistentFunctionScoping', suggestions: 1 },
          ],
        },
      ],
    });
  });
});
