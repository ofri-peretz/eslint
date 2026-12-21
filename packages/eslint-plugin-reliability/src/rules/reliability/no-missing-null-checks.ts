/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-missing-null-checks
 * Detects potential null pointer dereferences
 * CWE-476: NULL Pointer Dereference
 *
 * @see https://cwe.mitre.org/data/definitions/476.html
 * @see https://rules.sonarsource.com/javascript/RSPEC-2259/
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  isAnyType,
  isNullableType,
  isUnknownType,
  MessageIcons,
  namesOneOf,
  propertyName,
} from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';

type MessageIds =
  | 'missingNullCheck'
  | 'useOptionalChaining'
  | 'useNullishCoalescing'
  | 'addExplicitCheck';

export interface Options {
  /** Ignore in test files. Default: true */
  ignoreInTests?: boolean;

  /** Require explicit null checks. Default: false */
  requireExplicitChecks?: boolean;
}

type RuleOptions = [Options?];

/**
 * Returns true if the identifier resolves to:
 *   - A NEVER_NULL_GLOBALS entry (built-in / known singleton)
 *   - A catch-clause parameter (`catch (e) { e.message }` — never null)
 *   - A variable initialized by `new X(...)` (constructor result is never null)
 *   - A top-level import (`import x from 'y'` — never null)
 *
 * For these, the rule should not demand a null check.
 */

/**
 * The value a declarator actually receives, through any chain of `=`.
 *
 * `var pets = exports.pets = []` is the ordinary CommonJS re-export idiom, and
 * the declarator's `init` for it is the ASSIGNMENT, not the array. None of the
 * non-null initialiser checks below match an AssignmentExpression, so every
 * later use of `pets` fell through to a CWE-476 report — on a value that is
 * demonstrably an array literal two tokens away.
 *
 * Measured over the 20-repository corpus, this rule produced 157,699 findings,
 * 56% of everything `recommended` reports across all 30 plugins. `express`'s
 * own `examples/mvc/db.js` opens with two of these declarations and draws a
 * finding on every subsequent line that touches either name.
 *
 * Only plain `=` is unwrapped. `a = b ||= c` and `a = b ??= c` can yield the
 * left operand, so their result is not the right-hand value and they keep the
 * conservative reading.
 */
function assignedValue(
  init: TSESTree.Expression | null,
): TSESTree.Expression | null {
  let current = init;
  while (current?.type === 'AssignmentExpression' && current.operator === '=') {
    current = current.right;
  }
  return current;
}

/**
 * Expressions the PLATFORM documents as returning null or undefined on a
 * perfectly normal path — not on error, not on a thrown exception.
 *
 * Matched on the method name plus the shape of the call, never on the
 * receiver's name: `rows.find(p)` and `db.find(p)` are the same evidence, and
 * `foo.getElementById` is not excluded for not being spelled `document`.
 *
 * `.get` is DELIBERATELY absent. `Map.prototype.get` really does return
 * undefined, but `axios.get`, `router.get`, `cache.get` and `storage.get` are
 * all far more common in real code and return something else entirely. One
 * entry would have re-added most of the noise this gate removes.
 */
const NULLABLE_RETURNS: ReadonlySet<string> = new Set([
  // Array — a miss is undefined
  'find',
  'findLast',
  'pop',
  'shift',
  // String / RegExp — a non-match is null
  'match',
  'exec',
  // DOM — a miss is null
  'getElementById',
  'querySelector',
  'closest',
  'getAttribute',
  'getNamedItem',
]);

/**
 * Does anything in this file say the value MIGHT be null?
 *
 * This inverts the question the rule used to ask. It used to report every
 * property access whose object could not be PROVEN non-null, which on real
 * source is very nearly every property access: 38,674 findings across the 8
 * pinned repositories, where all five security plugins together produce 36.
 * The rule's own notes had already measured the same thing from the other end
 * — "this rule alone was 56% of everything `recommended` produces across all
 * 30 plugins" — and answered it by growing the deny-list, which cannot
 * converge: the set of things that are never null is unbounded and unknowable
 * without types.
 *
 * So the burden moves. A finding now needs POSITIVE evidence, and returns the
 * evidence it found so the message can name it. No evidence, no finding —
 * `obj.property` on an unresolvable `obj` says nothing at all about `obj`, and
 * saying it anyway is what a type checker is for.
 *
 * Deliberately NOT evidence: a bare parameter, an `await`, or any unrecognised
 * call. Each was tried and each is indistinguishable from ordinary code.
 */
/**
 * A user-declared binding for `name`, as opposed to the ambient global.
 *
 * `undefined` and friends live in ESLint's global scope as variables with NO
 * definitions. Treating those as shadows makes every `= undefined` check
 * silently vacuous.
 */
function isShadowedBinding(
  scope: TSESLint.Scope.Scope | null,
  name: string,
): boolean {
  for (let s = scope; s; s = s.upper) {
    const variable = s.variables.find((v) => v.name === name);
    if (variable) return variable.defs.length > 0;
  }
  return false;
}

/**
 * `a`, `this`, `a.b.c` as a comparable key; null for anything computed or private.
 */
function accessKey(node: TSESTree.Node): string | null {
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'ThisExpression') return 'this';
  if (node.type === 'MemberExpression') {
    // `propertyName` reads `o.k`, `o['k']` and `` o[`k`] `` alike.
    const name = propertyName(node);
    const object = accessKey(node.object);
    return name === null || object === null ? null : `${object}.${name}`;
  }
  return null;
}

/**
 * Does `test` prove `<key>.length` is positive when it passes?
 *
 *   q.length            q.length > 0       q.length >= 1
 *   q.length !== 0      0 < q.length       and any `&&` containing one
 */
function provesNonEmpty(test: TSESTree.Expression, key: string): boolean {
  const isLength = (e: TSESTree.Node): boolean =>
    e.type === 'MemberExpression' &&
    propertyName(e) === 'length' &&
    accessKey(e.object) === key;
  const num = (e: TSESTree.Node): number | null =>
    e.type === 'Literal' && typeof e.value === 'number' ? e.value : null;
  if (isLength(test)) return true;
  if (test.type === 'LogicalExpression' && test.operator === '&&') {
    return provesNonEmpty(test.left, key) || provesNonEmpty(test.right, key);
  }
  if (test.type === 'BinaryExpression') {
    const { left, right, operator } = test;
    if (isLength(left)) {
      const n = num(right);
      if (n === null) return false;
      return (
        (operator === '>' && n >= 0) ||
        (operator === '>=' && n >= 1) ||
        ((operator === '!==' || operator === '!=') && n === 0)
      );
    }
    if (isLength(right)) {
      const n = num(left);
      if (n === null) return false;
      return (
        (operator === '<' && n >= 0) ||
        (operator === '<=' && n >= 1) ||
        ((operator === '!==' || operator === '!=') && n === 0)
      );
    }
  }
  return false;
}

/**
 * Array methods that remove elements.
 *
 * @vocabulary ECMAScript Array.prototype (pop, shift, splice) — defined by the
 * language, not by a consumer.
 */
const SHRINKING_CALLS: ReadonlySet<string> = new Set([
  'pop',
  'shift',
  'splice',
]);

/** Calls on `key` that change how many elements it holds, up to `upTo`. */
function countShrinkingCalls(
  root: TSESTree.Node,
  key: string,
  upTo: number,
): number {
  let count = 0;
  const walk = (node: TSESTree.Node): void => {
    if (
      node.type === 'CallExpression' &&
      node.callee.type === 'MemberExpression' &&
      namesOneOf(propertyName(node.callee), SHRINKING_CALLS) &&
      accessKey(node.callee.object) === key &&
      node.range[1] <= upTo
    ) {
      count++;
    }
    // `q = []`, `q.length = 0`, `q.length--`: a write to the array or to its
    // length can empty it between the test and the call.
    if (
      node.range[1] <= upTo &&
      ((node.type === 'AssignmentExpression' &&
        [key, `${key}.length`].includes(accessKey(node.left) ?? '')) ||
        (node.type === 'UpdateExpression' &&
          accessKey(node.argument) === `${key}.length`))
    ) {
      count++;
    }
    for (const k of Object.keys(node)) {
      if (k === 'parent') continue;
      const v = (node as unknown as Record<string, unknown>)[k];
      for (const c of Array.isArray(v) ? v : [v]) {
        if (
          c &&
          typeof c === 'object' &&
          typeof (c as TSESTree.Node).type === 'string'
        ) {
          walk(c as TSESTree.Node);
        }
      }
    }
  };
  walk(root);
  return count;
}

/**
 * `while (q.length) { const n = q.pop(); n.x }` — the loop test already proved
 * the pop returns a value. One shrinking call only: a second `pop()` in the same
 * iteration can run on an empty array, and so can the same call run twice by a
 * loop sitting between the guard and the call.
 */
function isPopGuardedByLength(
  call: TSESTree.CallExpression,
  declarator: TSESTree.Node,
): boolean {
  // The only caller has already matched `<receiver>.pop|shift(...)`.
  const callee = call.callee as TSESTree.MemberExpression;
  const key = accessKey(callee.object);
  if (key === null) return false;
  let child: TSESTree.Node = declarator;
  let p = (child as TSESTree.Node & { parent?: TSESTree.Node }).parent;
  while (p) {
    if (
      p.type === 'FunctionDeclaration' ||
      p.type === 'FunctionExpression' ||
      p.type === 'ArrowFunctionExpression'
    ) {
      return false;
    }
    let test: TSESTree.Expression | null | undefined;
    let body: TSESTree.Node | undefined;
    if (p.type === 'WhileStatement' || p.type === 'ForStatement') {
      test = p.test;
      body = p.body;
    } else if (p.type === 'IfStatement') {
      test = p.test;
      body = p.consequent;
    }
    if (test && body === child && provesNonEmpty(test, key)) {
      return countShrinkingCalls(body, key, call.range[1]) === 1;
    }
    // Any other loop on the way up runs the call again, and its own test says
    // nothing about the array.
    if (
      p.type === 'WhileStatement' ||
      p.type === 'DoWhileStatement' ||
      p.type === 'ForStatement' ||
      p.type === 'ForInStatement' ||
      p.type === 'ForOfStatement'
    ) {
      return false;
    }
    child = p;
    p = (child as TSESTree.Node & { parent?: TSESTree.Node }).parent;
  }
  return false;
}

/**
 * `const parts = s.split('@'); parts.pop()` — splitting on a non-empty string
 * always yields at least one element, so the FIRST pop or shift cannot miss.
 * A second removal, or one inside a loop or a later callback, still can.
 */
function isFirstRemovalFromSplit(
  call: TSESTree.CallExpression,
  scope: TSESLint.Scope.Scope,
): boolean {
  const { object } = call.callee as TSESTree.MemberExpression;
  if (isNeverEmptySplit(object)) return true;
  if (object.type !== 'Identifier') return false;
  let s: TSESLint.Scope.Scope | null = scope;
  while (s && !s.variables.some((v) => v.name === object.name)) s = s.upper;
  const def = s?.variables.find((v) => v.name === object.name)?.defs[0];
  if (def?.type !== 'Variable' || !def.node.init) return false;
  if (!isNeverEmptySplit(def.node.init)) return false;
  const home = def.parent.parent as TSESTree.Node;
  for (
    let p: TSESTree.Node | undefined = call.parent;
    p && p !== home;
    p = p.parent
  ) {
    if (/Function|(?:While|For\w*)Statement$/.test(p.type)) return false;
  }
  return countShrinkingCalls(home, object.name, call.range[1]) === 1;
}

/** `x.split(',')`. An empty or pattern separator can yield `[]`, as can a limit. */
function isNeverEmptySplit(node: TSESTree.Node): boolean {
  if (node.type !== 'CallExpression' || node.arguments.length !== 1) {
    return false;
  }
  const [separator] = node.arguments;
  return (
    node.callee.type === 'MemberExpression' &&
    propertyName(node.callee) === 'split' &&
    separator.type === 'Literal' &&
    typeof separator.value === 'string' &&
    separator.value !== ''
  );
}

function nullabilityEvidence(
  ident: TSESTree.Identifier,
  scope: TSESLint.Scope.Scope,
  seen: Set<string> = new Set(),
): 'declared-without-initializer' | 'assigned-null' | 'nullable-return' | null {
  // Only a write BEFORE the read can have filled the binding. An unpositioned
  // write count let a later assignment excuse an earlier dereference:
  //
  //   let m = null
  //   const hooks = m.hooks     // reads null — must report
  //   m = result.m              // and this cannot un-read it
  //
  // `readAt` is the position of the access being judged.
  // `ident` may be a synthetic node without a range — the layer-2 tests feed
  // exactly that to exercise the dedupe-key fallbacks, and this rule is built
  // to tolerate it. Treating a range-less read as positioned at infinity means
  // every write counts as "before" it, which is the conservative answer.
  //
  // A scope REFERENCE is different: it was resolved from real source, so its
  // identifier always has a range and no fallback is needed there.
  const readAt = ident.range?.[0] ?? Number.POSITIVE_INFINITY;
  // `const alias = hit` must not launder the evidence. One level of aliasing
  // defeated this gate completely — found by the adversarial wave, where it was
  // 1 of 11 genuine null-dereferences the first cut walked past.
  if (seen.has(ident.name)) return null;
  seen.add(ident.name);
  let s: TSESLint.Scope.Scope | null = scope;
  while (s) {
    const variable = s.variables.find((v) => v.name === ident.name);
    if (!variable) {
      s = s.upper;
      continue;
    }
    if (variable.defs.length !== 1) return null;
    const [def] = variable.defs;
    if (def.type !== 'Variable' || def.node?.type !== 'VariableDeclarator')
      return null;

    const declarator = def.node as TSESTree.VariableDeclarator;
    // `const [, a] = s.match(re)` binds ELEMENTS. Whether `a` can be null says
    // nothing about the container's evidence, and a null container is already
    // judged at the destructuring itself (checkDestructuring).
    // (Layer-2 tests feed declarators without an `id`; tolerate that.)
    const bound = declarator.id as TSESTree.BindingName | undefined;
    if (bound && bound.type !== 'Identifier') return null;
    // A read inside a function that closes over this binding runs whenever that
    // function is called, which is not "after the textually earlier writes".
    // A handler declared further down (`enter() { info = node }`) fills the
    // binding before the reader is ever invoked, so there ANY write counts.
    const readInClosure = scope.variableScope !== s.variableScope;
    // `declare const source: Loader` has no initializer BY DEFINITION — the
    // value lives in another module and the declaration only names its type.
    // Reading it as "declared, never written" reported every ambient binding.
    const declaration = (def as { parent?: TSESTree.Node | null }).parent;
    if (declaration?.type === 'VariableDeclaration' && declaration.declare) {
      return null;
    }
    const init = assignedValue(declarator.init);

    // `let x;` — nothing has been put in it yet, so reading through it is the
    // textbook CWE-476 the rule is named for.
    //
    // A loop head is NOT that, even though it parses identically: `for (const
    // x of list)` is a VariableDeclarator with a null `init`, and the value is
    // bound by the loop rather than left empty. Missing this made the loop
    // variable of every `for…of` in the corpus a finding — the single largest
    // source of what survived the first cut of this gate.
    if (init === null) {
      const declParent = (
        declarator as TSESTree.Node & { parent?: TSESTree.Node }
      ).parent;
      const loopParent = (
        declParent as (TSESTree.Node & { parent?: TSESTree.Node }) | undefined
      )?.parent;
      if (
        loopParent?.type === 'ForOfStatement' ||
        loopParent?.type === 'ForInStatement'
      ) {
        return null;
      }
      // A later assignment is the normal way to fill a deferred binding:
      //
      //   let activeConfig
      //   if (linked) activeConfig = load() else activeConfig = defaults()
      //   activeConfig.file            // not a null deref
      //
      // Proving WHICH branches assign needs definite-assignment analysis, and
      // without it the honest reading of "it is written somewhere" is "this is
      // ordinary deferred initialisation". Only a binding that is never
      // written at all is unambiguously a read of undefined.
      const written = variable.references.some(
        (reference) =>
          reference.isWrite() &&
          !reference.init &&
          (readInClosure || reference.identifier.range[0] < readAt),
      );
      if (written) return null;
      return 'declared-without-initializer';
    }

    // `const x = null` / `= undefined`.
    //
    // Subject to the SAME zero-writes rule as the uninitialised case, and it
    // was not — an inconsistency in this gate that the 20-repository ledger
    // exposed at 4,954 findings. `let childModel = null` followed by
    // `childModel = result.childModel` is declare-then-assign, the most common
    // shape in JavaScript, and reading it as "this is null" reported every use
    // that followed. A `const` cannot be written, so a genuine `const x = null`
    // still reports.
    // A LATER write, not counting the declaration's own initializer — ESLint
    // models `const x = 1` as a write reference too, so an unfiltered count
    // disqualifies every initialised binding.
    const reassigned = variable.references.some(
      (reference) =>
        reference.isWrite() &&
        !reference.init &&
        (readInClosure || reference.identifier.range[0] < readAt),
    );
    if (reassigned) return null;
    if (init.type === 'Literal' && init.value === null) return 'assigned-null';
    // `undefined` is a GLOBAL in ESLint's scope model, so a plain
    // `scopeHasBinding` lookup always finds it and would disable this arm
    // entirely. Only a binding with DEFS is a real shadow — `const undefined =
    // x` or a parameter — and only that should suppress.
    if (
      init.type === 'Identifier' &&
      init.name === 'undefined' &&
      !isShadowedBinding(s, 'undefined')
    ) {
      return 'assigned-null';
    }

    // `const alias = hit` — follow the binding rather than stopping here.
    //
    // Resolved from the DECLARATOR's scope `s`, not the read's scope. The
    // alias initializer was written where the declarator is, so a nested
    // function that happens to rebind the same name must not answer for it:
    //
    //   const hit = rows.find(...)
    //   const alias = hit
    //   function g() { const hit = {}; return alias.name }   // still reports
    if (init.type === 'Identifier') {
      return nullabilityEvidence(init, s, seen);
    }

    // `const hit = c ? rows.find(...) : null` — a conditional is nullable when
    // EITHER arm is. Stopping at the ConditionalExpression let the null arm
    // through untouched.
    if (init.type === 'ConditionalExpression') {
      for (const arm of [init.consequent, init.alternate]) {
        if (arm.type === 'Literal' && arm.value === null)
          return 'assigned-null';
        // A bare `undefined` arm is the same evidence as a `null` one. Falling
        // through to the alias walk lost it, because resolving the global
        // `undefined` finds a variable with no definitions and answers null.
        if (
          arm.type === 'Identifier' &&
          arm.name === 'undefined' &&
          !isShadowedBinding(s, 'undefined')
        ) {
          return 'assigned-null';
        }
        if (arm.type === 'Identifier') {
          const viaArm = nullabilityEvidence(arm, s, seen);
          if (viaArm) return viaArm;
        }
        if (
          arm.type === 'CallExpression' &&
          arm.callee.type === 'MemberExpression' &&
          namesOneOf(propertyName(arm.callee), NULLABLE_RETURNS)
        ) {
          return 'nullable-return';
        }
      }
      return null;
    }

    // `const hit = rows.find(...)` — the platform says this is undefined on a
    // miss, and the miss is the path nobody writes a test for.
    if (
      init.type === 'CallExpression' &&
      init.callee.type === 'MemberExpression' &&
      namesOneOf(propertyName(init.callee), NULLABLE_RETURNS)
    ) {
      const method = propertyName(init.callee);
      if (
        (method === 'pop' || method === 'shift') &&
        (isPopGuardedByLength(init, declarator) ||
          isFirstRemovalFromSplit(init, s))
      ) {
        return null;
      }
      return 'nullable-return';
    }
    return null;
  }
  return null;
}

/**
 * Resolve the base of a member expression and ask whether it carries evidence.
 *
 * `this` and `this.#field` return false without asking: `this` inside a method
 * is the instance, and a private field is defined whenever it is reachable.
 */
function baseHasNullabilityEvidence(
  objectNode: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  let base: TSESTree.Node = objectNode;
  while (base.type === 'MemberExpression') {
    base = (base as TSESTree.MemberExpression).object;
  }
  if (base.type !== 'Identifier') return false;
  return nullabilityEvidence(base as TSESTree.Identifier, scope) !== null;
}

/**
 * Check if property access has null/undefined check
 *
 * Exported for direct Layer-2 unit testing: the `node.optional` and
 * ChainExpression early returns are defensive duplicates of checks both
 * callers perform before invoking this helper, so they are unreachable
 * through the rule's listeners.
 */
export function hasNullCheck(
  node: TSESTree.MemberExpression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  // Check if node itself uses optional chaining
  if (node.optional) {
    return true;
  }

  // Check if parent is optional chaining
  const parent = (node as TSESTree.Node & { parent?: TSESTree.Node }).parent;
  if (parent && parent.type === 'ChainExpression') {
    return true;
  }

  // Check if used with nullish coalescing
  if (usesNullishCoalescing(node)) {
    return true;
  }

  const objectText = sourceCode.getText(node.object);

  // Short-circuit AND: `obj && obj.prop` — the right side of && runs only
  // when the left side is truthy, so obj is guaranteed non-null here.
  // Walk up one level (CallExpression wraps MemberExpression for `obj && obj.method()`)
  // Short-circuit AND: everything in the RIGHT operand of `&&` runs only when the
  // left operand was truthy. Walking one fixed step up from the access found
  // `m && m[1]` and missed `m && hasAnyFlag(m[1] as string)` — the same guard with
  // the access nested inside a call and a type assertion. Walk to the `&&`
  // instead of guessing how many wrappers sit under it, stopping at a function
  // boundary because the right operand's guard does not follow a callback into
  // some later call.
  {
    let cur: TSESTree.Node = node;
    for (let depth = 0; depth < 16; depth++) {
      const up: TSESTree.Node | undefined = (
        cur as TSESTree.Node & { parent?: TSESTree.Node }
      ).parent;
      if (!up) break;
      if (
        up.type === 'FunctionDeclaration' ||
        up.type === 'FunctionExpression' ||
        up.type === 'ArrowFunctionExpression'
      ) {
        break;
      }
      if (
        up.type === 'LogicalExpression' &&
        (up as TSESTree.LogicalExpression).operator === '&&' &&
        (up as TSESTree.LogicalExpression).right === cur
      ) {
        // Exact identity, or a chain that starts at the guarded value. `endsWith`
        // had the relation backwards: in `wrapper.obj && obj.prop` the left text
        // ends with `obj`, but it guards `wrapper.obj` — a DIFFERENT value.
        const left = (up as TSESTree.LogicalExpression).left;
        const leftText = sourceCode.getText(left);
        if (
          chainStartsWith(leftText, objectText) ||
          conjunctGuards(left, node.object, sourceCode)
        ) {
          return true;
        }
      }
      // `!x || x.y`, `x == null || x.y`: the right operand of `||` runs only
      // when the left was FALSY, so a falsy guard on the same binding on the
      // left covers it. `x || x.y` is the opposite and does not.
      if (
        up.type === 'LogicalExpression' &&
        (up as TSESTree.LogicalExpression).operator === '||' &&
        (up as TSESTree.LogicalExpression).right === cur &&
        falsyGuardTargets((up as TSESTree.LogicalExpression).left).some(
          (target) => guardsSameValue(target, node.object, sourceCode),
        )
      ) {
        return true;
      }
      cur = up;
    }
  }

  // A ternary guards ONE of its arms, and which one depends on what the test
  // proves.
  //
  //   winner ? winner.value : 0                the CONSEQUENT is safe
  //   winner === undefined ? 'unset' : winner.value   the ALTERNATE is safe
  //
  // Only the consequent was read, so `x === undefined ? … : x.y` — the shape a
  // formatter writes when the empty case is the short one — reported on the arm
  // that can only run when x is present. The depth limit is gone with it: the
  // access can sit inside a template literal inside a call inside the arm, and
  // counting levels decided whether the guard was found.
  {
    let cur: TSESTree.Node = node;
    for (let depth = 0; depth < 24; depth++) {
      const p: TSESTree.Node | undefined = (
        cur as TSESTree.Node & { parent?: TSESTree.Node }
      ).parent;
      if (!p) break;
      if (
        p.type === 'FunctionDeclaration' ||
        p.type === 'FunctionExpression' ||
        p.type === 'ArrowFunctionExpression'
      ) {
        // A callback declared inside the narrowed arm runs no earlier than
        // the ternary itself, so a `const` the ternary narrowed is still
        // narrowed inside it (#1564). Anything else — `let`, a parameter —
        // can have changed by the time the callback runs, so the walk still
        // stops here for those.
        if (isConstBinding(rootBinding(node.object, sourceCode))) {
          cur = p;
          continue;
        }
        break;
      }
      if (p.type === 'ConditionalExpression') {
        const ternary = p as TSESTree.ConditionalExpression;
        const test = ternary.test;
        if (
          ternary.consequent === cur &&
          (chainStartsWith(sourceCode.getText(test), objectText) ||
            isNullCheckForObject(test, node.object, sourceCode))
        ) {
          return true;
        }
        if (
          ternary.alternate === cur &&
          falsyGuardTargets(test).some((target) =>
            guardsSameValue(target, node.object, sourceCode),
          )
        ) {
          return true;
        }
      }
      cur = p;
    }
  }

  // Explicit null/truthy check in enclosing if statement
  if (hasExplicitNullCheck(node, sourceCode)) {
    return true;
  }

  // `if (!obj) return` earlier in the same statement list
  if (isGuardedByEarlyExit(node, sourceCode)) {
    return true;
  }

  return false;
}

/**
 * A statement that cannot fall through to the one after it.
 *
 * A block counts by its LAST statement: `{ log(); return }` leaves, `{ return;
 * log() }` is unreachable code that this rule has no business excusing, and
 * `{}` proves nothing.
 */
function endsInExit(
  stmt: TSESTree.Statement,
  sourceCode?: TSESLint.SourceCode,
): boolean {
  switch (stmt.type) {
    case 'ExpressionStatement':
      return (
        sourceCode !== undefined && isNeverCall(stmt.expression, sourceCode)
      );
    case 'ReturnStatement':
    case 'ThrowStatement':
    case 'ContinueStatement':
    case 'BreakStatement':
      return true;
    case 'BlockStatement': {
      const last = stmt.body[stmt.body.length - 1];
      return last !== undefined && endsInExit(last, sourceCode);
    }
    case 'TryStatement': {
      // A try/catch leaves only if EVERY way through it leaves: the block and
      // the handler both. `try { return run() } catch (e) { throw e }` is a
      // branch that cannot fall through, and reading only the last statement of
      // the enclosing block called it fall-through — so the guard before it was
      // lost. A `finally` that leaves settles it on its own.
      if (stmt.finalizer !== null && endsInExit(stmt.finalizer, sourceCode)) {
        return true;
      }
      if (!endsInExit(stmt.block, sourceCode)) return false;
      return stmt.handler === null || endsInExit(stmt.handler.body, sourceCode);
    }
    default:
      return false;
  }
}

/**
 * Node `process` methods that never return.
 *
 * @vocabulary Node.js process API (exit, abort) — defined by the runtime.
 */
const PROCESS_TERMINATORS: ReadonlySet<string> = new Set(['exit', 'abort']);

/**
 * A call that cannot return, decided from this file alone.
 *
 * `if (!r) fail('x'); r.index` is a guard exactly like `if (!r) return`, and
 * TypeScript reads it that way. With a program the rule asks the checker (see
 * typeSaysNonNullable); without one, three cases are certain from syntax:
 * `process.exit()` / `process.abort()`, and a callee that resolves in this file
 * to a function or variable declared `(...) => never`. Anything else — an
 * imported helper, a method on a parameter — is NOT assumed to be `never`.
 */
function isNeverCall(
  expr: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  const call = expr.type === 'AwaitExpression' ? expr.argument : expr;
  if (call.type !== 'CallExpression') return false;
  const callee = call.callee;
  const isNever = (ret: TSESTree.TSTypeAnnotation | undefined): boolean =>
    ret?.typeAnnotation.type === 'TSNeverKeyword';
  if (
    callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'process' &&
    namesOneOf(propertyName(callee), PROCESS_TERMINATORS)
  ) {
    return !isShadowedBinding(sourceCode.getScope(callee), 'process');
  }
  if (callee.type !== 'Identifier') return false;
  for (
    let sc: TSESLint.Scope.Scope | null = sourceCode.getScope(callee);
    sc;
    sc = sc.upper
  ) {
    const variable = sc.variables.find((v) => v.name === callee.name);
    if (!variable) continue;
    if (variable.defs.length !== 1) return false;
    const [def] = variable.defs;
    const node = def.node as TSESTree.Node;
    // A parameter's `def.node` is the FUNCTION it belongs to, whose own return
    // type says nothing about what the parameter does when called.
    if (def.type === 'FunctionName') {
      return isNever(
        (node as TSESTree.FunctionDeclaration | TSESTree.TSDeclareFunction)
          .returnType,
      );
    }
    if (def.type !== 'Variable') return false;
    const { init, id } = node as TSESTree.VariableDeclarator;
    if (
      init &&
      (init.type === 'ArrowFunctionExpression' ||
        init.type === 'FunctionExpression') &&
      isNever(init.returnType)
    ) {
      return true;
    }
    const annotation = id.typeAnnotation?.typeAnnotation;
    return (
      annotation?.type === 'TSFunctionType' && isNever(annotation.returnType)
    );
  }
  return false;
}

/**
 * The expressions a test proves falsy when it passes: `!x` → x, `x == null` /
 * `undefined === x` → x, and for `a || b` the union of both arms.
 *
 * An `||` guard fires whenever ANY arm does, so every arm's target is a
 * candidate. An `&&` guard fires only when every arm does, so it is not a guard
 * on any one of them and yields nothing.
 */
function falsyGuardTargets(test: TSESTree.Expression): TSESTree.Expression[] {
  if (test.type === 'UnaryExpression' && test.operator === '!') {
    return [test.argument];
  }
  if (
    test.type === 'BinaryExpression' &&
    (test.operator === '==' || test.operator === '===')
  ) {
    const isNil = (e: TSESTree.Expression | TSESTree.PrivateIdentifier) =>
      (e.type === 'Literal' && e.value === null) ||
      (e.type === 'Identifier' && e.name === 'undefined');
    if (isNil(test.right)) return [test.left];
    if (isNil(test.left)) return [test.right as TSESTree.Expression];
    return [];
  }
  if (test.type === 'LogicalExpression' && test.operator === '||') {
    return [...falsyGuardTargets(test.left), ...falsyGuardTargets(test.right)];
  }
  return [];
}

/**
 * The variable a (possibly member) expression is rooted in, resolved through
 * the scope chain from where the expression sits — or null when the root is not
 * a declared binding (an implicit global, `this`, a call).
 */
function rootBinding(
  expr: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): TSESLint.Scope.Variable | null {
  let base: TSESTree.Node = expr;
  while (base.type === 'MemberExpression') base = base.object;
  const name = (base as { name?: string }).name;
  for (
    let s: TSESLint.Scope.Scope | null = sourceCode.getScope(base);
    s;
    s = s.upper
  ) {
    const variable = s.variables.find((v) => v.name === name);
    if (variable) return variable;
  }
  return null;
}

/**
 * A `const` binding can never be reassigned, so a ternary that has already
 * narrowed it stays valid inside a nested callback declared in the narrowed
 * arm — the closure cannot run before the ternary's own evaluation, and
 * nothing afterwards can rebind a `const`. TypeScript 5.4+ keeps exactly this
 * narrowing across closures for the same reason (#1564):
 *
 *   const take = list.find(...)
 *   return take ? items.map((x) => x.answers[take.id]) : []
 *
 * A `let` or a parameter gives no such guarantee — it may be written between
 * the ternary and the callback running — so only `const` passes.
 */
function isConstBinding(variable: TSESLint.Scope.Variable | null): boolean {
  if (!variable || variable.defs.length !== 1) return false;
  const def = variable.defs[0];
  if (def.type !== 'Variable') return false;
  const declaration = (def as { parent?: TSESTree.Node | null }).parent;
  return (
    declaration?.type === 'VariableDeclaration' && declaration.kind === 'const'
  );
}

/**
 * Does `guarded` name the same value as `object`?
 *
 * Same LEXICAL BINDING first — an outer `if (!hit) return` says nothing about
 * an inner `let hit` that shadows it, and comparing source text alone would
 * have let the outer guard excuse the inner read. Then the same spelling, so
 * that `a.b` is matched by `if (!a.b)` and not by `if (!a.c)`.
 */
function guardsSameValue(
  guarded: TSESTree.Expression,
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  const binding = rootBinding(guarded, sourceCode);
  return (
    binding !== null &&
    binding === rootBinding(object, sourceCode) &&
    chainStartsWith(sourceCode.getText(guarded), sourceCode.getText(object))
  );
}

/** The statements a node is a direct member of, if it is a statement. */
function statementListOf(
  node: TSESTree.Node,
): readonly TSESTree.Statement[] | null {
  switch (node.type) {
    case 'Program':
    case 'BlockStatement':
      return node.body as TSESTree.Statement[];
    case 'SwitchCase':
      return node.consequent;
    default:
      return null;
  }
}

/**
 * A falsy guard that LEAVES is a null check for everything after it:
 *
 *   const hit = rows.find(r => r.ok)
 *   if (!hit) return null
 *   return hit.name                  // hit is non-null here
 *
 * `isNullCheckForObject` cannot accept `if (!obj)` — inside that guard the
 * object IS null. What makes the shape safe is the exit: a preceding sibling
 * statement whose falsy test names the object and whose consequent ends in
 * return / throw / continue / break cannot fall through, so nothing after it in
 * the same statement list runs with the object null.
 *
 * Every enclosing statement list is consulted, because a guard covers the
 * statements after it however deeply they nest. Only PRECEDING siblings count:
 * a read before the guard is the bug the guard was written for, and a guard
 * inside a nested block says nothing about the list around it. The guard must
 * name the SAME BINDING as the read — see guardsSameValue. This is the shape of
 * every `getOrNotFound` helper, and the rule reported all of them.
 */
function isGuardedByEarlyExit(
  node: TSESTree.MemberExpression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  let child: TSESTree.Node = node;
  let parent = (child as TSESTree.Node & { parent?: TSESTree.Node }).parent;
  while (parent) {
    const list = statementListOf(parent);
    if (list) {
      const index = list.indexOf(child as TSESTree.Statement);
      for (let i = 0; i < index; i++) {
        const stmt = list[i];
        if (
          stmt.type === 'IfStatement' &&
          endsInExit(stmt.consequent, sourceCode) &&
          falsyGuardTargets(stmt.test).some((guarded) =>
            guardsSameValue(guarded, node.object, sourceCode),
          )
        ) {
          return true;
        }
      }
    }
    child = parent;
    parent = (child as TSESTree.Node & { parent?: TSESTree.Node }).parent;
  }
  return false;
}

/**
 * Check for explicit null checks in if statements
 */
function hasExplicitNullCheck(
  node: TSESTree.MemberExpression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  // Walk up the AST to find if statements
  let current: TSESTree.Node | null = node;
  let depth = 0;
  const maxDepth = 10;

  while (current && depth < maxDepth) {
    const parent = (current as TSESTree.Node & { parent?: TSESTree.Node })
      .parent;

    if (parent && parent.type === 'IfStatement') {
      // Check if the test condition contains a null check for our object
      const test = parent.test;
      if (isNullCheckForObject(test, node.object, sourceCode)) {
        return true;
      }
    }

    // `while (m) { m[1] }` and `for (; m; ) { m[1] }`: a loop test guards the
    // BODY it controls. Not a `do … while` (its body runs before the test) and
    // not a read after the loop.
    if (
      parent &&
      (parent.type === 'WhileStatement' || parent.type === 'ForStatement') &&
      parent.test &&
      parent.body === current &&
      conjunctGuards(parent.test, node.object, sourceCode)
    ) {
      return true;
    }

    current = parent as TSESTree.Node;
    depth++;
  }

  return false;
}

/**
 * The root an expression is rooted in — `a.b.c` and `a.b()` both root at `a`.
 */
function rootText(
  expr: TSESTree.Node,
  sourceCode: TSESLint.SourceCode,
): string {
  let base: TSESTree.Node = expr;
  for (;;) {
    if (base.type === 'MemberExpression') base = base.object;
    else if (base.type === 'CallExpression') base = base.callee;
    else break;
  }
  return sourceCode.getText(base);
}

/**
 * Does `guard` cover `objectText`? The same value, or a chain that STARTS with it —
 * checking `response` protects `response.data.items`, as the truthy branch of
 * isNullCheckForObject already reads it.
 *
 * A computed link continues the chain exactly as a dotted one does. Reading only
 * `${guard}.` meant a check on `m` did not cover `m[0]`, so
 * `m ? m[0].length : 0` reported — every regex match in a parser is written that
 * way.
 */
function chainStartsWith(guard: string, objectText: string): boolean {
  if (guard === objectText) return true;
  if (!objectText.startsWith(guard)) return false;
  const rest = objectText.slice(guard.length);
  // Neither `?.` nor `!` gets an arm: an optional access answers `hasNullCheck`
  // before the chain is compared, and a non-null assertion is unwrapped before
  // the object's text is taken. Neither could be matched here, and an arm no
  // test can reach is a claim, not caution.
  return rest.startsWith('.') || rest.startsWith('[');
}

function rootGuards(
  root: string,
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  return chainStartsWith(root, sourceCode.getText(object));
}

/**
 * An optional chain rooted at `object`: `found?.[1]`, `hit?.meta`, `x?.f()`.
 */
function isOptionalChainRootedAt(
  expr: TSESTree.Node,
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  return (
    expr.type === 'ChainExpression' &&
    rootGuards(rootText(expr.expression, sourceCode), object, sourceCode)
  );
}

/**
 * Tests that prove `object` is an object WHEN THEY PASS — two forms TypeScript
 * narrows on that the truthy and `!== null` checks below do not read:
 *
 *   'value' in token            `in` throws on null and undefined, so the
 *                               consequent runs only with an object. Only the
 *                               RIGHT operand is narrowed; the left is a key.
 *   found?.[1] !== undefined    an optional chain is non-nullish only when its
 *   if (found?.[1])             root was — TypeScript narrows `found` here and
 *                               this file did not, so `found[1]` on the next
 *                               line reported.
 *
 * Both came from burgee, a CLI framework linted without type information,
 * where `'value' in token ? token.value : undefined` and `if (found?.[1] !==
 * undefined) … found[1]` were the correct rewrites that "did not satisfy" the
 * rule. Equality to null/undefined is deliberately NOT here: `found?.[1] ===
 * undefined` passes when found is null.
 */
function narrowsToObject(
  test: TSESTree.Expression,
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  if (test.type === 'BinaryExpression' && test.operator === 'in') {
    return rootGuards(sourceCode.getText(test.right), object, sourceCode);
  }
  if (isOptionalChainRootedAt(test, object, sourceCode)) {
    return true;
  }
  if (
    test.type === 'BinaryExpression' &&
    (test.operator === '!==' || test.operator === '!=')
  ) {
    const isNil = (e: TSESTree.Node): boolean =>
      (e.type === 'Literal' && e.value === null) ||
      (e.type === 'Identifier' && e.name === 'undefined');
    if (isNil(test.right)) {
      return isOptionalChainRootedAt(test.left, object, sourceCode);
    }
    if (isNil(test.left)) {
      return isOptionalChainRootedAt(test.right, object, sourceCode);
    }
  }
  return false;
}

/**
 * Check if a test expression is a null check for a specific object
 */
function isNullCheckForObject(
  test: TSESTree.Expression,
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  const objectText = sourceCode.getText(object);

  if (narrowsToObject(test, object, sourceCode)) {
    return true;
  }

  // `Boolean(x)` and `!!x` are the truthy test `x`, spelled as a call.
  if (
    test.type === 'CallExpression' &&
    test.callee.type === 'Identifier' &&
    test.callee.name === 'Boolean' &&
    test.arguments.length === 1 &&
    test.arguments[0].type !== 'SpreadElement'
  ) {
    return isNullCheckForObject(test.arguments[0], object, sourceCode);
  }
  if (
    test.type === 'UnaryExpression' &&
    test.operator === '!' &&
    test.argument.type === 'UnaryExpression' &&
    test.argument.operator === '!'
  ) {
    return isNullCheckForObject(test.argument.argument, object, sourceCode);
  }

  // Truthy check: `if (obj)` or `if (obj.prop)` — direct truthy guard proves
  // non-null. Also covers nested chains: `if (response) { response.data.items }`
  // because checking the root (response) implicitly protects the full chain.
  if (test.type === 'Identifier' || test.type === 'MemberExpression') {
    const testText = sourceCode.getText(test);
    // `chainStartsWith` reads a computed link as it reads a dotted one, so
    // `if (m) { m[1].length }` is covered like `if (m) { m.x.length }`.
    if (chainStartsWith(testText, objectText)) {
      return true;
    }
  }

  // Handle binary expressions like obj !== null, obj != undefined
  if (test.type === 'BinaryExpression') {
    const { left, right, operator } = test;
    if (
      operator === '!==' ||
      operator === '!=' ||
      operator === '===' ||
      operator === '=='
    ) {
      const leftText = sourceCode.getText(left);
      const rightText = sourceCode.getText(right);

      if (
        (leftText === objectText &&
          (rightText === 'null' || rightText === 'undefined')) ||
        (rightText === objectText &&
          (leftText === 'null' || leftText === 'undefined'))
      ) {
        return true;
      }
    }
  }

  // Handle logical expressions like obj !== null && obj !== undefined
  if (test.type === 'LogicalExpression') {
    return (
      isNullCheckForObject(test.left, object, sourceCode) ||
      isNullCheckForObject(test.right, object, sourceCode)
    );
  }

  // Unary negation: `if (!obj)` is a FALSY guard — inside it the object is
  // null. The safe shape, `if (!obj) return` BEFORE the read, is handled by
  // isGuardedByEarlyExit.

  return false;
}

/**
 * Platform methods that miss with `null` only.
 *
 * @vocabulary ECMAScript / DOM (exec, match, getElementById, querySelector,
 * closest, getAttribute, getNamedItem) — defined by the platform.
 */
const NULL_ONLY_RETURNS: ReadonlySet<string> = new Set([
  'exec',
  'match',
  'getElementById',
  'querySelector',
  'closest',
  'getAttribute',
  'getNamedItem',
]);

/**
 * Does the producer of this binding yield `null`, and nothing else nullish, on
 * every path? `exec()` returns a match or `null`, so one `!== null` excludes all
 * of it. `find()` / `pop()` / `shift()` miss with `undefined`, but a SUCCESSFUL
 * result can itself be a `null` element, so they are not here: they need both
 * strict checks (or `!= null`).
 */
function producerMissesWithNullOnly(
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  const variable = rootBinding(object, sourceCode);
  const def = variable?.defs[0];
  if (variable?.defs.length !== 1 || def?.type !== 'Variable') return false;
  const init = assignedValue((def.node as TSESTree.VariableDeclarator).init);
  if (
    init?.type !== 'CallExpression' ||
    init.callee.type !== 'MemberExpression'
  ) {
    return false;
  }
  return namesOneOf(propertyName(init.callee), NULL_ONLY_RETURNS);
}

/** `a && b && c` as `[a, b, c]`. */
function andOperands(expr: TSESTree.Expression): TSESTree.Expression[] {
  return expr.type === 'LogicalExpression' && expr.operator === '&&'
    ? [...andOperands(expr.left), ...andOperands(expr.right)]
    : [expr];
}

/** `a || b || c` as `[a, b, c]`. */
function orOperands(expr: TSESTree.Expression): TSESTree.Expression[] {
  return expr.type === 'LogicalExpression' && expr.operator === '||'
    ? [...orOperands(expr.left), ...orOperands(expr.right)]
    : [expr];
}

/**
 * Reads `test` as a comparison of one value against null/undefined and says
 * what it tests, or null when it is anything else.
 *
 *   x == null   x === undefined   null == x   typeof x === 'undefined'
 *       -> { text: 'x', nullishWhenTrue: true }
 *   x != null   x !== null        typeof x !== 'undefined'
 *       -> { text: 'x', nullishWhenTrue: false }
 */
function nullishComparison(
  test: TSESTree.Node,
  sourceCode: TSESLint.SourceCode,
): { text: string; nullishWhenTrue: boolean } | null {
  if (test.type !== 'BinaryExpression') return null;
  const { left, right, operator } = test;
  if (!['==', '===', '!=', '!=='].includes(operator)) return null;
  const nullishWhenTrue = operator === '==' || operator === '===';
  const isNullish = (e: TSESTree.Node): boolean =>
    (e.type === 'Literal' && e.value === null && e.raw === 'null') ||
    (e.type === 'Identifier' && e.name === 'undefined');
  const isTypeofUndefined = (e: TSESTree.Node): boolean =>
    e.type === 'Literal' && e.value === 'undefined';
  const typeofOperand = (e: TSESTree.Node): TSESTree.Node | null =>
    e.type === 'UnaryExpression' && e.operator === 'typeof' ? e.argument : null;
  for (const [a, b] of [
    [left, right],
    [right, left],
  ] as const) {
    if (isNullish(b) && !isNullish(a)) {
      return { text: accessKey(a) ?? sourceCode.getText(a), nullishWhenTrue };
    }
    const inner = typeofOperand(a);
    if (inner && isTypeofUndefined(b)) {
      return {
        text: accessKey(inner) ?? sourceCode.getText(inner),
        nullishWhenTrue,
      };
    }
  }
  return null;
}

/** Does anything inside `region` write to `rootName` (or one of its members)? */
function writesTo(
  region: TSESTree.Node,
  rootName: string,
  sourceCode: TSESLint.SourceCode,
): boolean {
  const visit = (node: unknown): boolean => {
    if (!node || typeof node !== 'object') return false;
    if (Array.isArray(node)) return node.some(visit);
    const cur = node as TSESTree.Node;
    if (typeof cur.type !== 'string') return false;
    if (cur.type === 'AssignmentExpression') {
      const target = sourceCode.getText(cur.left);
      if (target === rootName || target.startsWith(`${rootName}.`)) return true;
    }
    if (cur.type === 'UpdateExpression') {
      const target = sourceCode.getText(cur.argument);
      if (target === rootName || target.startsWith(`${rootName}.`)) return true;
    }
    return Object.keys(cur).some(
      (key) =>
        key !== 'parent' &&
        visit((cur as unknown as Record<string, unknown>)[key]),
    );
  };
  return visit(region);
}

/**
 * Is `object` PROVEN null/undefined where it is read, by a test that decides
 * whether this code runs at all?
 *
 *   x == null && x.prop            right of `&&`, left says x is nullish
 *   x != null || x.prop            right of `||`, left says x is NOT non-null
 *   if (x === undefined) { x.f() } consequent of a nullish test
 *   if (x != null) {} else { x.f() }, and the `? :` forms
 *
 * Unlike a missing guard, this is a certain TypeError, so it needs no other
 * evidence that the value may be null. Only the `&&` tree of an `if` test
 * proves its consequent and only the `||` tree its alternate; a write to the
 * value inside the guarded code cancels the proof.
 */
function isProvenNullishHere(
  read: TSESTree.Node,
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  const key = accessKey(object) ?? sourceCode.getText(object);
  const rootName = key.split(/[.[]/)[0];
  const says = (test: TSESTree.Expression, nullish: boolean): boolean => {
    const c = nullishComparison(test, sourceCode);
    return c !== null && c.text === key && c.nullishWhenTrue === nullish;
  };
  let child: TSESTree.Node = read;
  for (let node = read.parent; node; child = node, node = node.parent) {
    if (
      node.type === 'FunctionDeclaration' ||
      node.type === 'FunctionExpression' ||
      node.type === 'ArrowFunctionExpression'
    ) {
      return false;
    }
    let proves = false;
    if (node.type === 'LogicalExpression' && node.right === child) {
      proves =
        node.operator === '&&'
          ? andOperands(node.left).some((o) => says(o, true))
          : node.operator === '||'
            ? orOperands(node.left).some((o) => says(o, false))
            : false;
    } else if (
      (node.type === 'IfStatement' || node.type === 'ConditionalExpression') &&
      (child === node.consequent || child === node.alternate)
    ) {
      proves =
        child === node.consequent
          ? andOperands(node.test).some((o) => says(o, true))
          : orOperands(node.test).some((o) => says(o, false));
    }
    if (proves) return !writesTo(child, rootName, sourceCode);
  }
  return false;
}

/**
 * Does this test prove `object` non-nullish when it passes? Read through the
 * `&&` tree: any operand that is a guard on the object counts (`m && s.length
 * && m[1]`). Deliberately stricter than the `if` reading in
 * isNullCheckForObject:
 *
 * - `||` / `??` operands prove nothing about either side;
 * - `x === null` and `x == null` are the OPPOSITE of a guard;
 * - `x !== null` alone does not exclude `undefined`, which is what `find()`,
 *   `pop()` and `shift()` produce, and `x !== undefined` alone does not exclude
 *   `null`. Only the pair does, or `!== null` when the producer yields `null`
 *   and nothing else nullish (`exec()`); `x != null` covers both on its own.
 */
function conjunctGuards(
  test: TSESTree.Expression,
  object: TSESTree.Expression,
  sourceCode: TSESLint.SourceCode,
): boolean {
  const objectText = sourceCode.getText(object);
  let notNull = false;
  let notUndefined = false;
  for (const operand of andOperands(test)) {
    if (operand.type === 'LogicalExpression') continue;
    if (operand.type === 'BinaryExpression') {
      if (operand.operator === '===' || operand.operator === '==') continue;
      if (operand.operator === '!==') {
        const sides = [
          sourceCode.getText(operand.left),
          sourceCode.getText(operand.right),
        ];
        const other =
          sides[0] === objectText
            ? sides[1]
            : sides[1] === objectText
              ? sides[0]
              : null;
        if (other === 'null') {
          notNull = true;
          continue;
        }
        if (other === 'undefined') {
          notUndefined = true;
          continue;
        }
      }
    }
    if (isNullCheckForObject(operand, object, sourceCode)) return true;
  }
  if (notNull && notUndefined) return true;
  // One strict `!== null` is complete when the producer yields only null.
  return notNull && producerMissesWithNullOnly(object, sourceCode);
}

/**
 * Check if expression uses nullish coalescing
 */
function usesNullishCoalescing(node: TSESTree.Node): boolean {
  let current: TSESTree.Node | null = node;
  let depth = 0;
  const maxDepth = 5;

  while (current && depth < maxDepth) {
    const parent = (current as TSESTree.Node & { parent?: TSESTree.Node })
      .parent;

    if (
      parent &&
      parent.type === 'LogicalExpression' &&
      parent.operator === '??'
    ) {
      return true;
    }

    current = parent as TSESTree.Node;
    depth++;
  }

  return false;
}

export const noMissingNullChecks = createRule<RuleOptions, MessageIds>({
  name: 'no-missing-null-checks',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-missing-null-checks.md',
      description: 'Detects potential null pointer dereferences',
      cwe: 'CWE-476',
      cvss: 7.5,
    },
    hasSuggestions: true,
    messages: {
      missingNullCheck: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Missing null check',
        cwe: 'CWE-476',
        description: 'Potential null/undefined dereference detected',
        severity: 'HIGH',
        fix: 'Use optional chaining (?.) or add explicit null check',
        documentationLink:
          'https://rules.sonarsource.com/javascript/RSPEC-2259/',
      }),
      useOptionalChaining: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Optional Chaining',
        description: 'Use optional chaining operator',
        severity: 'LOW',
        fix: 'obj?.property?.method()',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining',
      }),
      useNullishCoalescing: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Nullish Coalescing',
        description: 'Use nullish coalescing operator',
        severity: 'LOW',
        fix: 'value ?? defaultValue',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing',
      }),
      addExplicitCheck: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Add Explicit Check',
        description: 'Add explicit null check',
        severity: 'LOW',
        fix: 'if (obj !== null) { obj.property }',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/null',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignoreInTests: {
            type: 'boolean',
            default: true,
            description: 'Ignore in test files',
          },
          requireExplicitChecks: {
            type: 'boolean',
            default: false,
            description: 'Require explicit null checks',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      ignoreInTests: true,
      requireExplicitChecks: false,
    },
  ],
  create(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    [options = {}],
  ) {
    const {
      ignoreInTests = true,
      // requireExplicitChecks = false, // Not used
    }: Options = options || {};

    const filename = context.filename;
    // `ignoreInTests` is documented ecosystem-wide as "Skip this rule in
    // `*.test.*` / `*.spec.*` files" — a glob with nothing to say about the
    // extension. The alternation here was `ts|tsx|js|jsx`, which quietly
    // dropped the option on `.mts`/`.cts`/`.mjs`/`.cjs`: `c.test.mts` reported
    // where `c.test.ts` did not, for the same source. `[cm]?` restores the
    // documented contract, and matches the `[cm]?[jt]sx?` tail of the devkit's
    // own `TEST_BASENAME`.
    //
    // Deliberately NOT the devkit's `isTestFilePath`: that helper also treats
    // `fixture|mock|e2e-spec|stories|story` basenames and whole test
    // DIRECTORIES as exempt, which would silence this rule on `.stories.ts`
    // and on every file under `__tests__/`. That is a far larger behaviour
    // change than the extension defect being fixed here.
    //
    // Two more spellings of the same thing: Jasmine and RSpec-style layouts
    // keep tests in a `specs/` directory, and `utils_spec.js` is the
    // underscore form of `utils.spec.js`. Both are matched as a whole path
    // segment / filename tail, so `product-specs-view/` stays production code.
    const isTestFile =
      ignoreInTests &&
      /(?:\.(?:test|spec)|_spec)\.[cm]?[jt]sx?$|(?:^|[\\/])specs[\\/]/.test(
        filename,
      );

    if (isTestFile) {
      return {};
    }

    const sourceCode = context.sourceCode;

    /**
     * TypeScript's verdict on the dereferenced object, when the parser built a
     * program. Its control-flow narrowing knows what this file cannot: that
     * `notFound(): never` ends the request, that an `asserts` call narrows,
     * that a declared `Page` return has no `undefined` in it.
     *
     * Veto-only. A nullable type falls through to the evidence gate, so types
     * never ADD a finding; `any` and `unknown` say nothing and fall through
     * too. Without a program this is inert and the syntax-only gate decides.
     */
    const services = hasParserServices(context)
      ? getParserServices(context)
      : null;
    function typeSaysNonNullable(objectNode: TSESTree.Expression): boolean {
      if (!services) return false;
      const type = getTypeOfNode(objectNode, services);
      if (isAnyType(type) || isUnknownType(type)) return false;
      return !isNullableType(type);
    }

    // Track reported MemberExpression nodes to prevent duplicate reports
    // Key format: "start-end" from node.range
    const reportedMemberExpressions = new Set<string>();

    /**
     * Get a unique key for a MemberExpression node to track if it's been reported
     */
    function getMemberExpressionKey(node: TSESTree.MemberExpression): string {
      // Use the node's range for a unique identifier
      // Range is [start, end] character positions in the source
      if (node.range && Array.isArray(node.range) && node.range.length >= 2) {
        return `me-${node.range[0]}-${node.range[1]}`;
      }
      // Fallback: use location if range is not available
      const loc = (node as TSESTree.Node & { loc?: TSESTree.SourceLocation })
        .loc;
      if (loc && loc.start) {
        return `me-${loc.start.line}-${loc.start.column}-${loc.end?.line || loc.start.line}-${loc.end?.column || loc.start.column}`;
      }
      // Last resort: use a hash of the node structure
      return `me-${JSON.stringify(node).slice(0, 50)}`;
    }

    /**
     * Check member expressions for null safety
     */
    function checkMemberExpression(node: TSESTree.MemberExpression) {
      // Skip if already using optional chaining
      if (node.optional) {
        return;
      }

      // Skip if parent is optional chaining
      const parent = (node as TSESTree.Node & { parent?: TSESTree.Node })
        .parent;
      if (parent && parent.type === 'ChainExpression') {
        return;
      }

      // Only report on the "deepest" member expression in a chain
      // If this member expression is the object of another member expression,
      // don't report it yet - let the deepest one be reported
      if (
        parent &&
        parent.type === 'MemberExpression' &&
        parent.object === node
      ) {
        return; // This is an intermediate member expression
      }

      // Check if object might be null/undefined
      // Check for Identifier or nested MemberExpression
      const objectNode = node.object;
      let shouldCheck = false;

      // Evidence-based: see nullabilityEvidence. A chain is judged by its BASE
      // — `a.b.c` carries no information about `a.b`, so asking about the
      // intermediate link would be guessing.
      const proven = isProvenNullishHere(node, objectNode, sourceCode);
      shouldCheck =
        proven ||
        (baseHasNullabilityEvidence(objectNode, sourceCode.getScope(node)) &&
          !typeSaysNonNullable(objectNode));

      if (shouldCheck && (proven || !hasNullCheck(node, sourceCode))) {
        const nodeKey = getMemberExpressionKey(node);
        if (reportedMemberExpressions.has(nodeKey)) {
          return; // Already reported
        }

        try {
          reportedMemberExpressions.add(nodeKey);
          context.report({
            node,
            messageId: 'missingNullCheck',
            suggest: [
              {
                messageId: 'useOptionalChaining',
                fix: () => null,
              },
              {
                messageId: 'useNullishCoalescing',
                fix: () => null,
              },
              {
                messageId: 'addExplicitCheck',
                fix: () => null,
              },
            ],
          });
        } catch {
          // Silently skip if there's an error
          return;
        }
      }
    }

    /**
     * Check call expressions for null safety (e.g., obj.method())
     * Only check if it's an actual method call, not just a property access
     */
    function checkCallExpression(node: TSESTree.CallExpression) {
      // Ensure this is actually a CallExpression (not just a MemberExpression)
      if (node.type !== 'CallExpression') {
        return;
      }

      // Only check if callee is a member expression (e.g., obj.method())
      // This ensures we only check method calls, not property accesses
      if (node.callee.type === 'MemberExpression') {
        const memberExpr = node.callee;

        // Skip if already using optional chaining
        if (memberExpr.optional) {
          return;
        }

        // Skip if parent is optional chaining
        const parent = (
          memberExpr as TSESTree.Node & { parent?: TSESTree.Node }
        ).parent;
        if (parent && parent.type === 'ChainExpression') {
          return;
        }

        // Skip if this MemberExpression was already reported by checkMemberExpression
        // We can't easily check this, so we'll rely on the fact that CallExpression
        // is only triggered for actual method calls, not property accesses

        // Check if object might be null/undefined
        const objectNode = memberExpr.object;
        let shouldCheck = false;

        // Evidence-based: see nullabilityEvidence. Only the BASE of a chain is
        // asked, because that is the only link this file can say anything about
        // — `a.b.c` says nothing about `a.b`.
        const proven = isProvenNullishHere(memberExpr, objectNode, sourceCode);
        shouldCheck =
          proven ||
          (baseHasNullabilityEvidence(
            objectNode,
            sourceCode.getScope(memberExpr),
          ) &&
            !typeSaysNonNullable(objectNode));

        if (shouldCheck && (proven || !hasNullCheck(memberExpr, sourceCode))) {
          const nodeKey = getMemberExpressionKey(memberExpr);
          if (reportedMemberExpressions.has(nodeKey)) {
            return; // Already reported by checkMemberExpression
          }

          try {
            reportedMemberExpressions.add(nodeKey);
            context.report({
              node: memberExpr,
              messageId: 'missingNullCheck',
              suggest: [
                {
                  messageId: 'useOptionalChaining',
                  fix: () => null,
                },
                {
                  messageId: 'useNullishCoalescing',
                  fix: () => null,
                },
                {
                  messageId: 'addExplicitCheck',
                  fix: () => null,
                },
              ],
            });
          } catch {
            // Silently skip if there's an error
            return;
          }
        }
      }
    }

    /**
     * `const { a } = v` and `const [a] = v` read through `v` as surely as
     * `v.a` does, and throw the same TypeError when `v` is null. Judged as
     * that read: the same evidence gate, the same guards.
     */
    function checkDestructuring(
      pattern: TSESTree.Node,
      value: TSESTree.Expression | null,
      at: TSESTree.Node,
    ) {
      if (pattern.type !== 'ObjectPattern' && pattern.type !== 'ArrayPattern') {
        return;
      }
      // A member value (`const { a } = el.dataset`) is already judged as the
      // `el.dataset` read it contains; the pattern adds a read of the binding.
      if (value?.type !== 'Identifier') return;
      if (
        !baseHasNullabilityEvidence(value, sourceCode.getScope(at)) ||
        typeSaysNonNullable(value)
      ) {
        return;
      }
      // The read the pattern performs, positioned where the pattern is, so the
      // guard search walks up from the destructuring statement.
      const read = {
        type: 'MemberExpression',
        object: value,
        property: value,
        computed: false,
        optional: false,
        range: value.range,
        loc: value.loc,
        parent: at,
      } as unknown as TSESTree.MemberExpression;
      if (hasNullCheck(read, sourceCode)) return;
      context.report({
        node: value,
        messageId: 'missingNullCheck',
        suggest: [
          { messageId: 'useOptionalChaining', fix: () => null },
          { messageId: 'useNullishCoalescing', fix: () => null },
          { messageId: 'addExplicitCheck', fix: () => null },
        ],
      });
    }

    return {
      // `for (const i of v)` reads through `v` as destructuring does: iterating
      // null or undefined throws the same TypeError.
      ForOfStatement(node: TSESTree.ForOfStatement) {
        checkDestructuring(
          { type: 'ArrayPattern' } as TSESTree.ArrayPattern,
          node.right,
          node,
        );
      },
      MemberExpression: checkMemberExpression,
      CallExpression: checkCallExpression,
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        checkDestructuring(node.id, node.init, node);
      },
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.operator === '=')
          checkDestructuring(node.left, node.right, node);
      },
    };
  },
});
