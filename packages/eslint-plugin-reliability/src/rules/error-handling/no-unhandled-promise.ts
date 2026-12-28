/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unhandled-promise
 * Detects unhandled Promise rejections
 * CWE-1024: Comparison of Classes by Name
 *
 * @see https://cwe.mitre.org/data/definitions/1024.html
 * @see https://rules.sonarsource.com/javascript/RSPEC-4635/
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  formatLLMMessage,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  MessageIcons,
  namesOneOf,
  propertyName,
} from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import type * as ts from 'typescript';

type MessageIds = 'unhandledPromise' | 'addCatch' | 'useTryCatch' | 'useAwait';

export interface Options {
  /** Ignore promises in test files. Default: true */
  ignoreInTests?: boolean;

  /**
   * Report only calls the file itself shows to be promise-producing. Default: true.
   *
   * Set `false` to restore the denylist-only behaviour, which produced 4,805
   * findings across 200 files of excalidraw.
   */
  requirePromiseEvidence?: boolean;

  /**
   * Names that return a promise and cannot be resolved from the file.
   * Default: `['fetch']`.
   */
  promiseReturning?: readonly string[];

  /**
   * Ignore promises in void expressions. Default: true.
   *
   * `void work()` is the explicit way to say the promise is dropped on purpose.
   * Set `false` to report it too.
   */
  ignoreVoidExpressions?: boolean;
}

type RuleOptions = [Options?];

/**
 * Built-in / library calls that are KNOWN to NOT return a promise.
 *
 * A DENYLIST, and that is the defect: it has to enumerate every synchronous
 * function in the world, and everything it has not heard of is treated as a
 * promise. Measured over 200 TypeScript files of excalidraw this rule produced
 * 4,805 findings — on `useDocusaurusContext()`, `clsx("col")`,
 * `require("./tree.svg")` and `dynamic(...)`, none of which is in the list
 * below and none of which is a promise.
 *
 * The list is kept because it is still a cheap first filter, but the decision
 * now belongs to `hasPromiseEvidence` below, which asks the opposite question:
 * does the FILE show this call to produce a promise?
 */
const NEVER_RETURNS_PROMISE_FUNCTIONS = new Set<string>([
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'setImmediate',
  'clearImmediate',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'queueMicrotask',
  'String',
  'Number',
  'Boolean',
  'Symbol',
  'BigInt',
  'parseInt',
  'parseFloat',
  'isNaN',
  'isFinite',
  'Array',
  'Object',
]);

const NEVER_RETURNS_PROMISE_METHODS = new Set<string>([
  // console / logger
  'log',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
  'group',
  'groupEnd',
  'time',
  'timeEnd',
  'assert',
  // Math
  'floor',
  'ceil',
  'round',
  'abs',
  'min',
  'max',
  'pow',
  'sqrt',
  'random',
  'sin',
  'cos',
  'tan',
  'log2',
  'log10',
  // String / Array helpers
  'slice',
  'split',
  'join',
  'concat',
  'includes',
  'indexOf',
  'lastIndexOf',
  'startsWith',
  'endsWith',
  'replace',
  'replaceAll',
  'trim',
  'toLowerCase',
  'toUpperCase',
  'repeat',
  'padStart',
  'padEnd',
  'charAt',
  'charCodeAt',
  'codePointAt',
  'push',
  'pop',
  'shift',
  'unshift',
  'splice',
  'reverse',
  'sort',
  'map',
  'filter',
  'reduce',
  'reduceRight',
  'forEach',
  'every',
  'some',
  'find',
  'findIndex',
  'flat',
  'flatMap',
  'fill',
  'copyWithin',
  'entries',
  'keys',
  'values',
  // JSON
  'parse',
  'stringify',
  // AbortController/AbortSignal
  'abort',
  'addEventListener',
  'removeEventListener',
  'dispatchEvent',
  // Date / Buffer / Number / Array static helpers (sync)
  'now',
  'parse',
  'UTC',
  'from',
  'of',
  'isArray',
  'isBuffer',
  'isInteger',
  'isFinite',
  'isNaN',
  'isSafeInteger',
  'fromCharCode',
  'fromCodePoint',
  'raw',
  // Object helpers (sync)
  'assign',
  'freeze',
  'isFrozen',
  'create',
  'defineProperty',
  'defineProperties',
  'getOwnPropertyDescriptor',
  'getOwnPropertyNames',
  'getPrototypeOf',
  'setPrototypeOf',
  'preventExtensions',
  'isExtensible',
  'seal',
  'isSealed',
  'fromEntries',
  // Promise constructors that are themselves a promise but the callee is OK
]);

/**
 * Globals whose methods are conventionally synchronous (no method on these
 * namespaces returns a Promise in the standard library). Used in addition
 * to `NEVER_RETURNS_PROMISE_METHODS` because matching by method name alone
 * is too coarse: `from` is sync on `Array`/`Buffer`/`Date` but could be
 * async on a user-defined object.
 */
const SYNC_NAMESPACE_OBJECTS = new Set<string>([
  'Math',
  'JSON',
  'Date',
  'Buffer',
  'Array',
  'Object',
  'Number',
  'String',
  'Boolean',
  'Symbol',
  'BigInt',
  'Reflect',
  'console',
  'process',
]);

/**
 * Returns true if the call MIGHT return a Promise (default — we want to
 * preserve detection for unknown calls). Returns false only when the
 * callee is a known synchronous built-in (`setTimeout`, `console.log`,
 * `Math.floor`, etc.) — those structurally never return promises and
 * firing on them produces FPs. Keeping the default as "could be a
 * promise" preserves recall on user-defined async functions.
 *
 * Exported for direct Layer-2 unit testing: the non-CallExpression early
 * return is only reachable when called with a non-call node (kept for the
 * future `checkIdentifier` listener), which the current CallExpression-only
 * listener never produces.
 */
/**
 * Does the FILE show this call to produce a promise?
 *
 * The four shapes a reader can verify from the source in front of them:
 *
 *   new Promise(…)              the constructor
 *   Promise.all / resolve / …   the statics
 *   x.then(…)                   the thenable protocol — the name IS the evidence
 *   f() where `async function f` or `const f = async () => …` is in scope
 *
 * plus any name the consumer configures in `promiseReturning`, because a rule
 * that decides from a name has to let the consumer own the name.
 */
const PROMISE_STATICS: ReadonlySet<string> = new Set([
  'all',
  'allSettled',
  'any',
  'race',
  'resolve',
  'reject',
]);

/**
 * Can anything inside `node` make an async function's promise reject?
 *
 * Looks for the four ways a handler or finalizer lets a rejection out: `throw`,
 * `Promise.reject(...)`, `await` (the awaited promise may reject), and
 * `return <call or new>` (the returned promise settles the outer one). Nested
 * functions are searched too: a `throw` in a callback is not a rethrow, but
 * telling the two apart is not worth a missed rejection, so it counts.
 */
function mayRejectOut(node: TSESTree.Node): boolean {
  let found = false;
  const visit = (n: unknown): void => {
    if (found || !n || typeof n !== 'object') return;
    if (Array.isArray(n)) {
      n.forEach(visit);
      return;
    }
    const cur = n as TSESTree.Node;
    if (typeof cur.type !== 'string') return;
    if (
      cur.type === AST_NODE_TYPES.ThrowStatement ||
      cur.type === AST_NODE_TYPES.AwaitExpression ||
      (cur.type === AST_NODE_TYPES.ReturnStatement &&
        cur.argument &&
        (cur.argument.type === AST_NODE_TYPES.CallExpression ||
          cur.argument.type === AST_NODE_TYPES.NewExpression)) ||
      (cur.type === AST_NODE_TYPES.MemberExpression &&
        cur.object.type === AST_NODE_TYPES.Identifier &&
        cur.object.name === 'Promise' &&
        propertyName(cur) === 'reject')
    ) {
      found = true;
      return;
    }
    for (const key of Object.keys(cur)) {
      if (key === 'parent') continue;
      visit((cur as unknown as Record<string, unknown>)[key]);
    }
  };
  visit(node);
  return found;
}

/**
 * Is this function an `async` function whose ENTIRE body is one `try` with a
 * `catch` that cannot let a rejection out?
 *
 * Such a promise settles fulfilled whatever the body does: every throw and
 * every rejected `await` inside the `try` lands in the `catch`, and the catch
 * (and any `finally`) contain no `throw`, `Promise.reject`, `await` or
 * `return <call>`. Statements ahead of the `try`, a missing `catch`
 * (`try/finally`) and an expression-bodied arrow all fall outside this and
 * stay reported: code before the `try` can throw into the promise.
 */
export function isNonRejectingAsyncWrapper(
  fn: TSESTree.Node | null | undefined,
): boolean {
  if (
    !fn ||
    (fn.type !== AST_NODE_TYPES.FunctionDeclaration &&
      fn.type !== AST_NODE_TYPES.FunctionExpression &&
      fn.type !== AST_NODE_TYPES.ArrowFunctionExpression) ||
    !fn.async ||
    fn.generator ||
    fn.body.type !== AST_NODE_TYPES.BlockStatement ||
    fn.body.body.length !== 1
  ) {
    return false;
  }
  const only = fn.body.body[0];
  if (only.type !== AST_NODE_TYPES.TryStatement || !only.handler) return false;
  if (mayRejectOut(only.handler.body)) return false;
  if (only.finalizer && mayRejectOut(only.finalizer)) return false;
  return true;
}

function isAsyncFunctionNode(node: TSESTree.Node | undefined | null): boolean {
  if (!node) return false;
  return (
    (node.type === 'FunctionDeclaration' ||
      node.type === 'FunctionExpression' ||
      node.type === 'ArrowFunctionExpression') &&
    node.async === true
  );
}

export function hasPromiseEvidence(
  node: TSESTree.CallExpression,
  promiseReturning: ReadonlySet<string>,
  resolveBinding: (name: string) => TSESTree.Node | null,
): boolean {
  // No `Import` branch: `import(x)` parses as an `ImportExpression`, not a
  // `CallExpression`, so this function is never called with one. A branch that
  // cannot be reached is not caution, it is a claim the tests cannot check —
  // the miss is recorded as an `FN:` case instead.

  // An immediately-invoked async function. The callee is the declaration, so
  // the evidence is right there with no scope lookup at all.
  if (isAsyncFunctionNode(node.callee)) return true;

  if (node.callee.type === 'MemberExpression') {
    const { object } = node.callee;
    if (
      object.type === 'Identifier' &&
      object.name === 'Promise' &&
      // `Promise['all']([…])` is the same static `Promise.all` is.
      namesOneOf(propertyName(node.callee), PROMISE_STATICS)
    ) {
      return true;
    }
    // `x.then(…)` and `x["then"](…)` are the same protocol; the second form
    // appears in minified and generated code, and reading only the Identifier
    // spelling meant the rule saw a promise in one and not the other.
    // Named `member`, not `propertyName`: a local of that name shadows the
    // imported helper, and the shadow only surfaces where something calls it.
    const member = propertyName(node.callee);
    if (member === 'then') return true;
    // `.finally` and `.catch` are chain LINKS, not evidence in themselves: the
    // promise is whatever they were called on. Without this recursion
    // `apiCall().then(f).finally(g)` had no evidence — the object is a
    // CallExpression, not an Identifier — so the documented ❌ chain went
    // silent the moment a `.finally` was appended to it.
    if (
      (member === 'finally' || member === 'catch') &&
      object.type === 'CallExpression' &&
      hasPromiseEvidence(object, promiseReturning, resolveBinding)
    ) {
      return true;
    }
    // `.finally(fn)` straight on a call's result: no other API this rule
    // meets takes a `finally` callback, and the promise's rejection passes
    // through it untouched, so `x().finally(fn)` floats whatever `x` is.
    if (
      member === 'finally' &&
      object.type === 'CallExpression' &&
      node.arguments.length === 1
    ) {
      return true;
    }
    return object.type === 'Identifier' && promiseReturning.has(object.name);
  }

  if (node.callee.type === 'Identifier') {
    if (promiseReturning.has(node.callee.name)) return true;
    const bound = resolveBinding(node.callee.name);
    return (
      isAsyncFunctionNode(bound) ||
      isPromiseReturningAnnotation(bound) ||
      returnsPromiseExpression(bound)
    );
  }

  return false;
}

/** A returned value that is a promise by its own syntax: no scope lookups. */
function isPromiseValue(value: TSESTree.Node | null | undefined): boolean {
  if (!value) return false;
  if (
    value.type === AST_NODE_TYPES.NewExpression &&
    value.callee.type === AST_NODE_TYPES.Identifier &&
    value.callee.name === 'Promise'
  ) {
    return true;
  }
  return (
    value.type === AST_NODE_TYPES.CallExpression &&
    hasPromiseEvidence(value, new Set(), () => null)
  );
}

/**
 * A NON-async function that hands a promise back: `function load() { return
 * Promise.reject(e) }`, `() => new Promise(...)`, `() => p.then(f)`. Calling it
 * produces a promise exactly as an `async` function does, so an un-awaited
 * call is as floating. Any `return` of the function's OWN body counts (nested
 * functions return for themselves); the other branch may throw or return a
 * plain value, the call can still yield a promise.
 */
function returnsPromiseExpression(
  fn: TSESTree.Node | null | undefined,
): boolean {
  if (
    !fn ||
    (fn.type !== AST_NODE_TYPES.FunctionDeclaration &&
      fn.type !== AST_NODE_TYPES.FunctionExpression &&
      fn.type !== AST_NODE_TYPES.ArrowFunctionExpression) ||
    fn.async ||
    fn.generator
  ) {
    return false;
  }
  if (fn.body.type !== AST_NODE_TYPES.BlockStatement) {
    return isPromiseValue(fn.body);
  }
  const visit = (node: unknown): boolean => {
    if (!node || typeof node !== 'object') return false;
    if (Array.isArray(node)) return node.some(visit);
    const cur = node as TSESTree.Node;
    if (typeof cur.type !== 'string') return false;
    if (
      cur.type === AST_NODE_TYPES.FunctionDeclaration ||
      cur.type === AST_NODE_TYPES.FunctionExpression ||
      cur.type === AST_NODE_TYPES.ArrowFunctionExpression
    ) {
      return false;
    }
    if (cur.type === AST_NODE_TYPES.ReturnStatement) {
      return isPromiseValue(cur.argument);
    }
    return Object.keys(cur).some(
      (key) =>
        key !== 'parent' &&
        visit((cur as unknown as Record<string, unknown>)[key]),
    );
  };
  return visit(fn.body.body);
}

/**
 * A parameter's own evidence: `save: () => Promise<void>`. The resolver hands
 * back the parameter's Identifier, and its annotation is what the file says a
 * call to it returns. A `(s: string) => void` writer says the opposite, and an
 * unannotated parameter says nothing — neither is a promise.
 */
function isPromiseReturningAnnotation(
  node: TSESTree.Node | null | undefined,
): boolean {
  if (node?.type !== 'Identifier') return false;
  const annotation = node.typeAnnotation?.typeAnnotation;
  if (annotation?.type !== 'TSFunctionType') return false;
  const returned = annotation.returnType?.typeAnnotation;
  return (
    returned?.type === 'TSTypeReference' &&
    returned.typeName.type === 'Identifier' &&
    returned.typeName.name === 'Promise'
  );
}

/**
 * Cypress commands (`cy.get(...).click().then(...)`) are chainables, not
 * promises: `.then` there takes a callback and nothing rejects into the void.
 * The chain's root is the global `cy`, matched by exact name.
 */
function isCypressChain(node: TSESTree.CallExpression): boolean {
  let current: TSESTree.Node = node;
  for (;;) {
    if (current.type === AST_NODE_TYPES.CallExpression)
      current = current.callee;
    else if (current.type === AST_NODE_TYPES.MemberExpression)
      current = current.object;
    else
      return (
        current.type === AST_NODE_TYPES.Identifier && current.name === 'cy'
      );
  }
}

export function isLikelyPromiseExpression(node: TSESTree.Node): boolean {
  if (node.type !== 'CallExpression') return false;
  const callee = (node as TSESTree.CallExpression).callee;

  // Direct calls — skip known synchronous built-ins
  if (callee.type === 'Identifier') {
    const name = (callee as TSESTree.Identifier).name;
    if (NEVER_RETURNS_PROMISE_FUNCTIONS.has(name)) return false;
    return true;
  }

  // Method calls — skip known synchronous methods (Math.*, Array.*,
  // String.*, console.*, JSON.*)
  if (callee.type === 'MemberExpression') {
    const prop = (callee as TSESTree.MemberExpression).property;
    if (prop.type === 'Identifier') {
      if (NEVER_RETURNS_PROMISE_METHODS.has((prop as TSESTree.Identifier).name))
        return false;
    }
    // Static helpers on known sync namespaces — `Buffer.from`, `Date.now`,
    // `Array.isArray`, `Object.keys`, etc. The standard library never
    // returns a Promise from any method on these globals.
    const obj = (callee as TSESTree.MemberExpression).object;
    if (
      obj.type === 'Identifier' &&
      SYNC_NAMESPACE_OBJECTS.has((obj as TSESTree.Identifier).name)
    ) {
      return false;
    }
    return true;
  }

  return true;
}

/**
 * Returns true when the call's parent indicates the promise is delegated
 * to a caller and therefore not "unhandled" at this site. This covers:
 *   - `return fn()` — the enclosing function returns the promise; its
 *     caller takes responsibility.
 *   - `() => fn()` — concise-body arrow returns the promise.
 *   - `.then(() => fn())` — already inside a promise chain (handled by
 *     `isInsidePromiseCallback`, but the arrow-body case is the same).
 */
function isPromiseDelegatedToCaller(node: TSESTree.CallExpression): boolean {
  const parent = (node as TSESTree.Node & { parent?: TSESTree.Node }).parent;
  if (!parent) return false;
  if (parent.type === 'ReturnStatement') return true;
  if (
    parent.type === 'ArrowFunctionExpression' &&
    (parent as TSESTree.ArrowFunctionExpression).body === node
  )
    return true;
  return false;
}

/**
 * Check if a CallExpression is inside a promise chain callback
 */
function isInsidePromiseCallback(node: TSESTree.CallExpression): boolean {
  let current: TSESTree.Node | null = node;
  let depth = 0;
  const maxDepth = 10;

  while (current && depth < maxDepth) {
    const parent = (current as TSESTree.Node & { parent?: TSESTree.Node })
      .parent;

    if (!parent) break;

    // Check if we're inside an arrow function or function expression
    if (
      parent.type === 'ArrowFunctionExpression' ||
      parent.type === 'FunctionExpression'
    ) {
      // Check if this function is an argument to a promise method (.then, .catch, .finally)
      const funcParent = (parent as TSESTree.Node & { parent?: TSESTree.Node })
        .parent;
      if (
        funcParent &&
        funcParent.type === 'CallExpression' &&
        funcParent.callee &&
        funcParent.callee.type === 'MemberExpression'
      ) {
        const memberExpr = funcParent.callee;
        // `p['then'](…)` settles the promise exactly as `p.then(…)` does.
        const settled = propertyName(memberExpr);
        if (settled !== null) {
          const methodName = settled;
          if (
            methodName === 'then' ||
            methodName === 'catch' ||
            methodName === 'finally'
          ) {
            // We're inside a promise chain callback
            return true;
          }
        }
      }
    }

    current = parent as TSESTree.Node;
    depth++;
  }

  return false;
}

/**
 * `Promise.all([…])` and the other three combinators — calls that take promises and
 * settle every one they are given. A promise passed to one of these is not floating:
 * the combinator's own result is the promise to handle, and this rule reports that.
 *
 * Named explicitly rather than "any `Promise.*`": `Promise.reject(p)` makes `p` the
 * REASON of a rejection and never settles it, so treating it as an owner would hide a
 * genuinely floating promise.
 */
const PROMISE_COMBINATORS = ['all', 'allSettled', 'any', 'race'];

function isPromiseCombinatorCall(node: TSESTree.CallExpression): boolean {
  const { callee } = node;
  return (
    callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'Promise' &&
    namesOneOf(propertyName(callee), PROMISE_COMBINATORS)
  );
}

/**
 * Is this expression's VALUE used by something, or is it thrown away?
 *
 * A promise floats when nobody holds it. Holding it is not only `await` and
 * `.catch`: assigning it to a binding, passing it as an argument, storing it on a
 * property and returning it all hand it to code that can settle it, and none of
 * those sites is where a `.catch` belongs. Reporting them meant
 * `Promise.race([work(), work()])` drew three findings for one expression — the
 * race, and each promise the race consumes.
 *
 * The walk passes through the forms that carry a value onward — a member/call
 * chain, a TS wrapper — and stops at the first parent that either discards it
 * (an expression statement, a non-final comma operand) or uses it (everything
 * else). `void x` is a discard: `ignoreVoidExpressions` is the option for that,
 * and it is on by default.
 */
function isValueConsumed(node: TSESTree.Node): boolean {
  let current: TSESTree.Node = node;

  for (;;) {
    const parent = (current as TSESTree.Node & { parent?: TSESTree.Node })
      .parent;
    if (!parent) return false;

    switch (parent.type) {
      case 'MemberExpression':
        // Reading a property off a promise does not settle it: `o[p]` uses it as a
        // key, `const t = p.then` takes the method and drops the promise. The one
        // member access that DOES carry it onward is a called `.then`/`.catch`/
        // `.finally`, and `isPromiseHandled` has already answered for those before
        // this function is asked — so everything that arrives here is a discard.
        return false;
      case 'CallExpression':
        // The callee is the chain continuing. An ARGUMENT is only in safe hands when
        // the receiving call settles what it is given — `Promise.race([p, q])` owns
        // both. `console.log(fetch(url))` does not, and the rule reports the inner
        // call there on purpose (2026-08-26): otherwise nothing reports it at all.
        //
        // The promise has to be INSIDE the iterable, too. `Promise.all(work())` hands
        // a promise where an iterable belongs: the combinator rejects on that, and a
        // `.catch` on it handles its own rejection, never `work()`'s. Only a promise
        // reached through the array literal is owned, which is why the walk must have
        // passed through one to arrive here.
        if (parent.callee !== current) {
          return (
            current.type === AST_NODE_TYPES.ArrayExpression &&
            isPromiseCombinatorCall(parent)
          );
        }
        break;
      case 'ArrayExpression':
        // The array is the value; where the array goes decides.
        break;
      case 'TSAsExpression':
      case 'TSNonNullExpression':
        // A cast or an assertion carries the value on unchanged.
        //
        // No `ChainExpression` arm: a promise inside one is answered `true` by
        // `isPromiseHandled` before this function is asked, so the case could
        // never run. An unreachable arm is a claim no test can check.
        break;
      case 'UnaryExpression':
        // `void p;` discards p. Keep walking to the statement.
        if (parent.operator !== 'void') return true;
        break;
      case 'ExpressionStatement':
        return false;
      case 'SequenceExpression':
        return parent.expressions[parent.expressions.length - 1] === current;
      default:
        return true;
    }

    current = parent as TSESTree.Node;
  }
}

function isEmptyFunction(node: TSESTree.Node): boolean {
  return (
    (node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      node.type === AST_NODE_TYPES.FunctionExpression) &&
    node.body.type === AST_NODE_TYPES.BlockStatement &&
    node.body.body.length === 0
  );
}

/**
 * `p.then(onFulfilled, onRejected)` — the rejection handler is the second argument.
 *
 * Only `.catch` and `.finally` counted as terminating a chain, so the two-argument
 * form of `.then` (the shape a bin entry uses: `main().then(ok, fail)`) read as
 * unhandled. A second argument that is `undefined` or `null` is the one-argument
 * form written out, and does not count.
 */
function isThenWithRejectionHandler(node: TSESTree.CallExpression): boolean {
  if (node.callee.type !== 'MemberExpression') return false;
  if (propertyName(node.callee) !== 'then') return false;
  const onRejected = node.arguments[1];
  if (onRejected === undefined) return false;
  // Only a CALLABLE second argument handles anything. `Promise.then` ignores a
  // non-callable `onRejected` and passes the rejection along, so `then(fn, 42)`
  // and the spelled-out `then(fn, undefined)` are the one-argument form.
  // `then(fn, handler as Handler)` is the same handler with a cast on it.
  let candidate: TSESTree.Node = onRejected;
  while (
    candidate.type === AST_NODE_TYPES.TSAsExpression ||
    candidate.type === AST_NODE_TYPES.TSSatisfiesExpression ||
    candidate.type === AST_NODE_TYPES.TSNonNullExpression ||
    candidate.type === AST_NODE_TYPES.TSTypeAssertion
  ) {
    candidate = candidate.expression;
  }

  // An empty function swallows the rejection without handling it — the same
  // verdict the `.catch(() => {})` branch gives.
  if (isEmptyFunction(candidate)) return false;

  switch (candidate.type) {
    case AST_NODE_TYPES.ArrowFunctionExpression:
    case AST_NODE_TYPES.FunctionExpression:
    case AST_NODE_TYPES.MemberExpression:
      return true;
    case AST_NODE_TYPES.Identifier:
      return candidate.name !== 'undefined';
    default:
      return false;
  }
}

/**
 * Does this `.catch(…)` call pass anything that could handle a rejection?
 *
 * `Promise.prototype.catch(x)` is `then(undefined, x)`, and a non-callable `x`
 * is ignored — so `.catch()`, `.catch(undefined)` and `.catch(null)` pass the
 * rejection straight through, exactly like the spelled-out one-argument
 * `.then` that `isThenWithRejectionHandler` already refuses to count.
 *
 * Deliberately narrower than that function: anything that is not provably
 * absent — an identifier, a call returning a handler (`.catch(log(ctx))`) — is
 * still assumed to handle it, as the terminator branch always has.
 */
function catchHasHandler(node: TSESTree.CallExpression): boolean {
  const handler = node.arguments[0];
  if (handler === undefined) return false;
  if (handler.type === AST_NODE_TYPES.Literal) return false;
  return !(
    handler.type === AST_NODE_TYPES.Identifier && handler.name === 'undefined'
  );
}

/**
 * Does anything DOWNSTREAM of this call actually handle a rejection?
 *
 * Walks `callee.object` through the chain-transparent links — `.then` and
 * `.finally` — looking for a `.catch` or a two-argument `.then`. Neither
 * transparent link handles a rejection on its own, so `p.then(f).finally(g)`
 * answers false while `p.catch(h).finally(g)` answers true.
 *
 * This exists so `.finally` can stop being treated as a terminator without
 * turning every `.finally` into a report: the question is not "is there a
 * `.finally`" but "is there a handler anywhere under it".
 */
function chainHasRejectionHandler(node: TSESTree.CallExpression): boolean {
  let current: TSESTree.Node = node;
  while (
    current.type === AST_NODE_TYPES.CallExpression &&
    current.callee.type === AST_NODE_TYPES.MemberExpression
  ) {
    const member = propertyName(current.callee);
    if (member === 'catch' && catchHasHandler(current)) return true;
    if (isThenWithRejectionHandler(current)) return true;
    // A handler-less `.catch()` is as transparent as `.then(f)`.
    if (member !== 'then' && member !== 'finally' && member !== 'catch') {
      return false;
    }
    current = current.callee.object;
  }
  return false;
}

/**
 * `new Promise((resolve) => resolve(p))` — `resolve` ADOPTS `p`: the outer promise
 * settles the way `p` does, so a rejection of `p` lands there and not nowhere.
 * Whether the outer promise is handled is the outer site's report to make.
 *
 * Only the executor's FIRST parameter is `resolve`, and the lookup goes through
 * scope so a shadowing `resolve` (or the second parameter, which is `reject` and
 * makes `p` a reason, never settling it) is not mistaken for it. The promise must
 * be the sole argument.
 */
function isAdoptedByExecutorResolve(
  node: TSESTree.CallExpression,
  getScope: (n: TSESTree.Node) => TSESLint.Scope.Scope,
): boolean {
  const parent = (node as TSESTree.Node & { parent?: TSESTree.Node }).parent;
  if (
    parent?.type !== AST_NODE_TYPES.CallExpression ||
    parent.arguments.length !== 1 ||
    parent.arguments[0] !== node ||
    parent.callee.type !== AST_NODE_TYPES.Identifier
  ) {
    return false;
  }
  const name = parent.callee.name;
  let scope: TSESLint.Scope.Scope | null = getScope(parent);
  while (scope) {
    const variable = scope.variables.find((v) => v.name === name);
    if (variable) {
      const def = variable.defs[0];
      if (def?.type !== 'Parameter') return false;
      const executor = def.node;
      return (
        (executor.type === AST_NODE_TYPES.ArrowFunctionExpression ||
          executor.type === AST_NODE_TYPES.FunctionExpression) &&
        executor.params[0] === def.name &&
        executor.parent?.type === AST_NODE_TYPES.NewExpression &&
        executor.parent.callee.type === AST_NODE_TYPES.Identifier &&
        executor.parent.callee.name === 'Promise' &&
        executor.parent.arguments[0] === executor
      );
    }
    scope = scope.upper;
  }
  return false;
}

/**
 * Check if promise is handled (has .catch, .then, or is awaited)
 *
 * Exported for direct Layer-2 unit testing: the Identifier branch is only
 * reachable when called with an Identifier node (kept for the future
 * `checkIdentifier` listener), which the current CallExpression-only
 * listener never produces.
 */
export function isPromiseHandled(node: TSESTree.Node): boolean {
  // For identifiers, check if they're used in a promise chain
  if (node.type === 'Identifier') {
    const parent = (node as TSESTree.Node & { parent?: TSESTree.Node }).parent;
    if (
      parent &&
      parent.type === 'MemberExpression' &&
      parent.object === node
    ) {
      if (parent.property.type === 'Identifier') {
        const methodName = parent.property.name;
        if (
          methodName === 'catch' ||
          methodName === 'then' ||
          methodName === 'finally'
        ) {
          // Check if this MemberExpression is used as a callee (called)
          const memberParent = (
            parent as TSESTree.Node & { parent?: TSESTree.Node }
          ).parent;
          if (
            memberParent &&
            memberParent.type === 'CallExpression' &&
            memberParent.callee === parent
          ) {
            // Promise is handled by .then(), .catch(), or .finally()
            return true;
          }
        }
      }
    }
  }

  // For CallExpressions, traverse up the AST to find if this promise is part of a handled chain
  let current: TSESTree.Node | null = node;
  let depth = 0;
  const maxDepth = 10;

  while (current && depth < maxDepth) {
    const parent = (current as TSESTree.Node & { parent?: TSESTree.Node })
      .parent;

    if (!parent) break;

    // Check if parent is a MemberExpression with .catch/.then/.finally
    if (parent.type === 'MemberExpression' && parent.object === current) {
      if (parent.property.type === 'Identifier') {
        const methodName = parent.property.name;
        if (
          methodName === 'catch' ||
          methodName === 'then' ||
          methodName === 'finally'
        ) {
          // Check if this MemberExpression is used as a callee (called)
          const memberParent = (
            parent as TSESTree.Node & { parent?: TSESTree.Node }
          ).parent;
          if (
            memberParent &&
            memberParent.type === 'CallExpression' &&
            memberParent.callee === parent
          ) {
            // Promise is handled by .then(), .catch(), or .finally()
            return true;
          }
        }
      }
    }

    // No `TryStatement` arm: a try block catches a rejection only through an
    // `await` inside it — answered just below. `try { save(); } catch {}` has
    // left the block by the time `save()` rejects, and a call in the catch or
    // finally clause is not guarded by the try at all.

    // Check if in await expression
    if (parent.type === 'AwaitExpression') {
      return true;
    }

    current = parent as TSESTree.Node;
    depth++;
  }

  return false;
}

/**
 * Is `node` inside the block of a `try` that has a `catch`, with no function in
 * between? That `catch` reads as guarding the call, and cannot see a rejection.
 */
function isInCatchGuardedBlock(node: TSESTree.Node): boolean {
  let current = node;
  while (current.parent && !isFunctionBoundary(current.parent)) {
    const parent: TSESTree.Node = current.parent;
    if (
      parent.type === AST_NODE_TYPES.TryStatement &&
      parent.block === current &&
      parent.handler
    ) {
      return true;
    }
    current = parent;
  }
  return false;
}

function isFunctionBoundary(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression ||
    node.type === AST_NODE_TYPES.ArrowFunctionExpression
  );
}

export const noUnhandledPromise = createRule<RuleOptions, MessageIds>({
  name: 'no-unhandled-promise',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-unhandled-promise.md',
      description: 'Detects unhandled Promise rejections',
      cwe: 'CWE-1024',
      cvss: 7.5,
    },
    hasSuggestions: true,
    messages: {
      unhandledPromise: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unhandled promise',
        cwe: 'CWE-1024',
        description: 'Unhandled Promise rejection detected',
        severity: 'HIGH',
        fix: 'Add .catch() handler or use try/catch with await',
        documentationLink:
          'https://rules.sonarsource.com/javascript/RSPEC-4635/',
      }),
      addCatch: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Add catch handler',
        description: 'Add .catch() handler to promise',
        severity: 'LOW',
        fix: 'promise.catch(error => console.error(error))',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/catch',
      }),
      useTryCatch: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use try/catch',
        description: 'Use try/catch with await',
        severity: 'LOW',
        fix: 'try { await promise; } catch (error) { handle(error); }',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch',
      }),
      useAwait: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use await',
        description: 'Use await to handle promise',
        severity: 'LOW',
        fix: 'await promise;',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignoreInTests: {
            type: 'boolean',
            default: true,
            description: 'Ignore promises in test files',
          },
          requirePromiseEvidence: {
            type: 'boolean',
            default: true,
            description:
              'Report only calls the file itself shows to be promise-producing.',
          },
          promiseReturning: {
            type: 'array',
            items: { type: 'string' },
            default: ['fetch'],
            description:
              'Names that return a promise and cannot be resolved from the file.',
          },
          ignoreVoidExpressions: {
            type: 'boolean',
            default: true,
            description: 'Ignore promises in void expressions',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      ignoreInTests: true,
      ignoreVoidExpressions: true,
    },
  ],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let ignoreInTests: boolean;
    let ignoreVoidExpressions: boolean;
    let requirePromiseEvidence: boolean;
    let promiseReturning: readonly string[];
    let promiseNames: Set<string>;

    /**
     * Resolve an identifier to the function it is bound to. Only a binding
     * whose initialiser is visible in this file counts — an imported name
     * resolves to an ImportSpecifier, which says nothing about what it
     * returns, and is correctly not evidence.
     */
    function resolveBinding(
      name: string,
      from: TSESTree.Node,
    ): TSESTree.Node | null {
      let scope = context.sourceCode.getScope(from);
      while (scope) {
        const variable = scope.variables.find((v) => v.name === name);
        if (variable) {
          const def = variable.defs[0];
          if (!def) return null;
          // A PARAMETER's `def.node` is the function that DECLARES it, not the
          // parameter — so `write` inside `async function main(write)` resolved
          // to `main`, inherited its `async`, and every `write(…)` in the body
          // reported as an unhandled promise. Burgee's `report.ts` drew three
          // per run on a `write: (s: string) => void`. What the file says about
          // a parameter is its default and its annotation, so hand back the
          // parameter itself and let `hasPromiseEvidence` read those.
          if (def.type === 'Parameter') {
            const pattern = (
              def.name as TSESTree.Node & { parent?: TSESTree.Node }
            ).parent;
            if (
              pattern?.type === 'AssignmentPattern' &&
              pattern.left === def.name
            ) {
              return pattern.right;
            }
            return def.name;
          }
          if (def.node.type === 'FunctionDeclaration') return def.node;
          if (def.node.type === 'VariableDeclarator') {
            return (def.node as TSESTree.VariableDeclarator).init ?? null;
          }
          return null;
        }
        scope = scope.upper as never;
      }
      return null;
    }

    // const sourceCode = context.sourceCode; // Not used

    /**
     * The checker's evidence, asked only where a `catch` is being trusted: the
     * call's type (or a member of its union) has a callable `then`. `any` has no
     * properties, so it is never evidence.
     */
    function isTypedThenableInTry(node: TSESTree.CallExpression): boolean {
      if (!hasParserServices(context) || !isInCatchGuardedBlock(node)) {
        return false;
      }
      const services = getParserServices(context);
      // `hasParserServices` already proved the program exists
      const checker = (services.program as ts.Program).getTypeChecker();
      const tsNode = services.esTreeNodeToTSNodeMap.get(node);
      const type = getTypeOfNode(node, services);
      return (type.isUnion() ? type.types : [type]).some((member) => {
        const then = member.getProperty('then');
        return (
          then !== undefined &&
          checker.getTypeOfSymbolAtLocation(then, tsNode).getCallSignatures()
            .length > 0
        );
      });
    }

    /**
     * Check call expressions for unhandled promises
     */
    function checkCallExpression(node: TSESTree.CallExpression) {
      // Skip CallExpressions that are inside promise chain callbacks
      if (isInsidePromiseCallback(node)) {
        return;
      }

      // `return fn()` / `() => fn()` — the promise is delegated to the
      // caller. Flagging here would force `await` everywhere a promise
      // is forwarded, which is wrong: forwarding IS handling.
      if (isPromiseDelegatedToCaller(node)) {
        return;
      }

      if (isCypressChain(node)) return;

      // `p["catch"](h)`: the inner call is handled by the computed catch. Only
      // `catch` — the `["then"]` spelling keeps its documented double report.
      {
        const up = node.parent;
        if (
          up?.type === AST_NODE_TYPES.MemberExpression &&
          up.object === node &&
          up.computed &&
          propertyName(up) === 'catch' &&
          up.parent?.type === AST_NODE_TYPES.CallExpression &&
          up.parent.callee === up &&
          catchHasHandler(up.parent)
        ) {
          return;
        }
      }

      // Skip calls to promise methods (.then, .catch, .finally) as they are handled by definition
      // But only if they have meaningful callbacks
      if (node.callee.type === 'MemberExpression') {
        // `p["catch"](h)` is `p.catch(h)`.
        const methodName = propertyName(node.callee);
        /**
         * `.catch` terminates a chain; `.then` and `.finally` do not.
         *
         * Including `then` here meant `fetch(url).then(r => r.json())` returned
         * before the handled-check could look further along for a `.catch` — so
         * the rule passed the exact shape it exists to catch, while reporting
         * `require("./tree.svg")`.
         *
         * `.finally` was in that set too, on the premise that it "terminates a
         * chain". It does not handle anything: `Promise.reject(e).finally(f)`
         * runs `f` and then rejects with the same `e`. Appending `.finally`
         * to the documented ❌ chain silenced it while leaving the rejection
         * exactly as unhandled — the same mistake as `then`, on the other
         * chain-transparent method. It is now transparent: the chain below it
         * is searched for a real rejection handler, and only finding one
         * returns.
         */
        if (methodName === 'finally' && !chainHasRejectionHandler(node)) {
          // Nothing downstream handles the rejection — fall through and report.
        } else if (methodName === 'catch' && !catchHasHandler(node)) {
          // `.catch()` / `.catch(undefined)` settles nothing — fall through.
        } else if (methodName === 'catch' || methodName === 'finally') {
          // Check if the callback is empty or meaningless
          if (
            node.arguments.length > 0 &&
            node.arguments[0].type === 'ArrowFunctionExpression'
          ) {
            const callback = node.arguments[0];
            if (
              callback.body.type === 'BlockStatement' &&
              callback.body.body.length === 0
            ) {
              // Empty callback - don't skip, this should be flagged
            } else {
              return; // Has meaningful callback, skip
            }
          } else {
            return; // Not an arrow function callback, assume it's handled
          }
        }
      }

      // A thenable by type inside a catch-guarded `try` needs no other evidence,
      // and no method-name denylist: `repo.find()` can be a promise.
      if (!isTypedThenableInTry(node)) {
        // Check if it's a promise-returning function
        if (!isLikelyPromiseExpression(node)) {
          return;
        }

        // The denylist above says what is definitely NOT a promise; this asks
        // whether the file shows anything that IS one.
        if (
          requirePromiseEvidence &&
          !hasPromiseEvidence(node, promiseNames, (name) =>
            resolveBinding(name, node),
          )
        ) {
          return;
        }
      }

      // `f()` where `f` is declared in this file as an async function whose whole
      // body is a try/catch that does not rethrow: its promise cannot reject.
      if (
        node.callee.type === AST_NODE_TYPES.Identifier &&
        isNonRejectingAsyncWrapper(resolveBinding(node.callee.name, node))
      ) {
        return;
      }

      // Check if it's already handled
      if (isPromiseHandled(node)) {
        return;
      }

      // The value goes somewhere — a binding, an argument, a property, the caller.
      // Whoever receives it is where a `.catch` belongs, not here.
      if (isValueConsumed(node)) {
        return;
      }

      // `new Promise((resolve) => resolve(p))` — the outer promise adopts `p`.
      if (
        isAdoptedByExecutorResolve(node, (n) => context.sourceCode.getScope(n))
      ) {
        return;
      }

      // `p.then(onFulfilled, onRejected)` carries its rejection handler.
      if (isThenWithRejectionHandler(node)) {
        return;
      }

      // Check if it's in a void expression
      if (ignoreVoidExpressions) {
        const parent = (node as TSESTree.Node & { parent?: TSESTree.Node })
          .parent;
        if (
          parent &&
          parent.type === 'UnaryExpression' &&
          parent.operator === 'void'
        ) {
          return;
        }
      }

      // This call is an argument to another call.
      //
      // The skip exists so one defect produces one finding: in
      // `wrapPromise(fetch(url))` both calls are promise candidates and both
      // would report. But it was UNCONDITIONAL, and when the outer call is not
      // a promise candidate — `console.log(fetch(url))` is the everyday one —
      // nothing reported at all. The outer is not a candidate, the inner was
      // skipped, and the unhandled rejection went unmentioned. Six documented
      // misses across two plugins were this one branch.
      //
      // Deciding on the OUTER call keeps one-finding-per-defect and recovers
      // the miss: whichever of the two is a promise reports, and when both
      // are, only the outer does.
      //
      // The chain test below deliberately still reads the DOTTED spelling
      // only. Routing it through `propertyName` looks like an obvious
      // improvement and is not: it made `wrap(p)["then"](h)` report twice and
      // `wrap(p)["catch"](h)` report once, because four other sites in this
      // rule read the same property and they do not all agree yet. That is a
      // separate change with its own measurements, and `p["then"](…)` is
      // already handled by `hasPromiseEvidence`.
      const parent = (node as TSESTree.Node & { parent?: TSESTree.Node })
        .parent;
      if (parent && parent.type === 'CallExpression') {
        const grandParent = (
          parent as TSESTree.Node & { parent?: TSESTree.Node }
        ).parent;
        // ONE lookup, two questions. The chain method is read once with
        // `propertyName`, which answers for `wrap(p)["then"]` as well as
        // `wrap(p).then`; `inPromiseChain` then keeps the DOTTED-only meaning
        // it has always had, because widening it changed four other sites in
        // this rule at once and made `wrap(p)["then"](h)` report twice.
        //
        // Testing the grandparent twice was the same question asked in two
        // shapes, and left an arm only a synthetic node could reach.
        const chainOn =
          grandParent?.type === 'MemberExpression' &&
          grandParent.object === parent
            ? grandParent
            : null;
        const outerChainMethod =
          chainOn === null ? null : propertyName(chainOn);
        // All three, unlike the maintainability twin where `.catch`/`.finally`
        // are unreachable here because its handled-check returns first. The
        // two rules reached the same behaviour by different routes, and the
        // difference is real: trimming these arms fails two cases in this
        // plugin and none in that one.
        const inPromiseChain =
          chainOn !== null &&
          chainOn.property.type === 'Identifier' &&
          (outerChainMethod === 'then' ||
            outerChainMethod === 'catch' ||
            outerChainMethod === 'finally');
        // `arguments.includes` and not `callee ===`: in `getPromise()(x)` this
        // call is the CALLEE, where the outer call is the promise.
        const isArgument = parent.arguments.some((a) => a === (node as never));
        // The outer call is also a promise when a chain method is called ON it,
        // in either spelling. This decides only whether to SKIP the inner call,
        // so widening it can lose a report but never add one.
        const outerIsPromise =
          outerChainMethod === 'then' ||
          outerChainMethod === 'catch' ||
          outerChainMethod === 'finally' ||
          hasPromiseEvidence(parent, promiseNames, (name) =>
            resolveBinding(name, parent),
          );
        if (!inPromiseChain && (!isArgument || outerIsPromise)) {
          return;
        }
      }

      context.report({
        node,
        messageId: 'unhandledPromise',
        suggest: [
          {
            messageId: 'addCatch',
            fix: () => null, // Cannot auto-fix without context
          },
          {
            messageId: 'useTryCatch',
            fix: () => null,
          },
          {
            messageId: 'useAwait',
            fix: () => null,
          },
        ],
      });
    }

    /**
     * Check identifier expressions for unhandled promises
     * Note: Currently unused, keeping for future implementation
     */
    /*
    function checkIdentifier(node: TSESTree.Identifier) {
      // Skip identifiers that are inside promise chain callbacks
      if (isInsidePromiseCallback({ type: 'CallExpression', callee: node, arguments: [], optional: false } as TSESTree.CallExpression)) {
        return;
      }

      // Check if it's a promise-like identifier
      if (!isLikelyPromiseExpression(node)) {
        return;
      }

      if (
        requirePromiseEvidence &&
        !hasPromiseEvidence(node, promiseNames, (name) => resolveBinding(name, node))
      ) {
        return;
      }

      // Check if it's already handled
      if (isPromiseHandled(node)) {
        return;
      }

      // Check if it's in a void expression
      if (ignoreVoidExpressions) {
        const parent = (node as TSESTree.Node & { parent?: TSESTree.Node }).parent;
        if (parent && parent.type === 'UnaryExpression' && parent.operator === 'void') {
          return;
        }
      }

      context.report({
        node,
        messageId: 'unhandledPromise',
        suggest: [
          {
            messageId: 'addCatch',
            fix: () => null,
          },
          {
            messageId: 'useTryCatch',
            fix: () => null,
          },
          {
            messageId: 'useAwait',
            fix: () => null,
          },
        ],
      });
    }
    */

    /**
     * `new Promise(…)` and `import(…)` never reached this rule.
     *
     * It listens for `CallExpression`, and neither of those is one: `new X()`
     * parses as a `NewExpression` and `import(x)` as an `ImportExpression`.
     * Both produce a promise by grammar — there is nothing to infer — and both
     * were recorded as `FN:` cases rather than caught.
     *
     * The check is deliberately narrower than the CallExpression path. It
     * reports only when the promise is the whole statement, which is the one
     * arrangement where nobody can be using the result: not awaited, not
     * returned, not assigned, not chained. Anything else may be handled
     * somewhere this rule cannot see, and the CallExpression path already owns
     * the chains.
     */
    function checkStatementPromise(node: TSESTree.Node): void {
      const parent = (node as TSESTree.Node & { parent?: TSESTree.Node })
        .parent;
      if (parent?.type !== 'ExpressionStatement') return;
      context.report({ node, messageId: 'unhandledPromise' });
    }

    return {
      before() {
        const [options = {}] = currentOptions();
        ({
          ignoreInTests = true,
          ignoreVoidExpressions = true,
          requirePromiseEvidence = true,
          promiseReturning = ['fetch'],
        } = options || {});
        promiseNames = new Set(promiseReturning);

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
        const isTestFile =
          ignoreInTests && /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename);

        if (isTestFile) {
          return false;
        }
        return true;
      },
      CallExpression: checkCallExpression,
      ImportExpression: checkStatementPromise,
      NewExpression(node: TSESTree.NewExpression) {
        if (
          node.callee.type === 'Identifier' &&
          node.callee.name === 'Promise'
        ) {
          checkStatementPromise(node);
        }
      },
    };
  },
});
