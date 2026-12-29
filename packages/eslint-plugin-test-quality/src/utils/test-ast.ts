/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * What the rules of this plugin need to know about test code: which calls
 * declare suites, tests and hooks, and which calls assert. Decided from
 * bindings (imports, `require`, unshadowed globals), never from a file name or
 * a package manifest.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  formatLLMMessage,
  objectKeyName,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

export type SourceCode = Readonly<TSESLint.SourceCode>;
export type FunctionNode =
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionDeclaration;

export const docsUrl = (rule: string): string =>
  `https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-test-quality/docs/rules/${rule}.md`;

export const message = (
  rule: string,
  issueName: string,
  description: string,
  fix: string,
  severity: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM',
): string =>
  formatLLMMessage({
    icon: MessageIcons.WARNING,
    issueName,
    description,
    severity,
    fix,
    documentationLink: docsUrl(rule),
  });

export const isFunction = (
  node: TSESTree.Node | null | undefined,
): node is FunctionNode =>
  node?.type === AST_NODE_TYPES.FunctionExpression ||
  node?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  node?.type === AST_NODE_TYPES.FunctionDeclaration;

export function findVariable(
  sourceCode: SourceCode,
  id: TSESTree.Identifier,
): TSESLint.Scope.Variable | undefined {
  for (
    let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(id);
    scope;
    scope = scope.upper
  ) {
    const variable = scope.set.get(id.name);
    if (variable) return variable;
  }
  return undefined;
}

/** The module in `require('m')` or `require('m').x`, else null. */
function requiredModule(node: TSESTree.Expression | null): string | null {
  if (!node) return null;
  if (node.type === AST_NODE_TYPES.MemberExpression)
    return requiredModule(node.object);
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.Identifier ||
    node.callee.name !== 'require'
  )
    return null;
  const [source] = node.arguments;
  return source?.type === AST_NODE_TYPES.Literal &&
    typeof source.value === 'string'
    ? source.value
    : null;
}

export interface Binding {
  /** Module the name comes from; null for a global or a local declaration. */
  module: string | null;
  /** Exported name: `default`, `*`, or the named export. */
  imported: string;
  /** True for a name declared in this file that no module provides. */
  local: boolean;
  /** The initializer of a single-write local variable. */
  init: TSESTree.Expression | null;
}

/** Where the identifier's value comes from. */
export function bindingOf(
  sourceCode: SourceCode,
  id: TSESTree.Identifier,
): Binding {
  const variable = findVariable(sourceCode, id);
  const def = variable?.defs[0];
  const global: Binding = {
    module: null,
    imported: id.name,
    local: false,
    init: null,
  };
  if (!def) return global;
  if (def.type === 'ImportBinding') {
    const node = def.node as TSESTree.Node;
    const parent = def.parent as TSESTree.Node;
    if (parent.type !== AST_NODE_TYPES.ImportDeclaration) {
      const reference = (node as TSESTree.TSImportEqualsDeclaration)
        .moduleReference;
      return {
        ...global,
        module:
          reference.type === AST_NODE_TYPES.TSExternalModuleReference
            ? String((reference.expression as TSESTree.StringLiteral).value)
            : null,
        imported: '*',
      };
    }
    let imported = '*';
    if (node.type === AST_NODE_TYPES.ImportDefaultSpecifier)
      imported = 'default';
    if (node.type === AST_NODE_TYPES.ImportSpecifier)
      imported =
        node.imported.type === AST_NODE_TYPES.Identifier
          ? node.imported.name
          : String(node.imported.value);
    return { ...global, module: parent.source.value, imported };
  }
  if (def.type === 'Variable') {
    const declarator = def.node as TSESTree.VariableDeclarator;
    const module = requiredModule(declarator.init);
    if (module) {
      const name = def.name as TSESTree.Identifier;
      const property = name.parent;
      let imported = '*';
      if (property?.type === AST_NODE_TYPES.Property)
        imported = objectKeyName(property) ?? '*';
      else if (declarator.init?.type === AST_NODE_TYPES.MemberExpression)
        imported = propertyName(declarator.init) ?? '*';
      return { ...global, module, imported };
    }
    const single =
      declarator.id === def.name &&
      variable.references.filter((r) => r.isWrite()).length <= 1;
    return { ...global, local: true, init: single ? declarator.init : null };
  }
  return { ...global, local: true };
}

export interface Chain {
  /** The identifier the chain starts at. */
  root: TSESTree.Identifier;
  /** Property names after the root, in source order. */
  names: string[];
}

/** `a.b(x).c` -> root `a`, names `b`, `c`. Null for computed or other roots. */
export function chainOf(node: TSESTree.Node): Chain | null {
  const names: string[] = [];
  let current: TSESTree.Node = node;
  for (;;) {
    current = unwrapTypeSyntax(current);
    if (current.type === AST_NODE_TYPES.Identifier)
      return { root: current, names };
    if (current.type === AST_NODE_TYPES.CallExpression)
      current = current.callee;
    else if (current.type === AST_NODE_TYPES.TaggedTemplateExpression)
      current = current.tag;
    else if (current.type === AST_NODE_TYPES.MemberExpression) {
      const name = propertyName(current);
      if (name === null) return null;
      names.unshift(name);
      current = current.object;
    } else return null;
  }
}

export const RUNNER_MODULES = new Set([
  '@jest/globals',
  '@playwright/test',
  'bun:test',
  'jest',
  'mocha',
  'node:test',
  'test',
  'uvu',
  'vitest',
]);

const SUITES = new Set([
  'describe',
  'context',
  'suite',
  'xdescribe',
  'xcontext',
  'fdescribe',
  'fcontext',
]);
const TESTS = new Set([
  'it',
  'test',
  'specify',
  'xit',
  'xtest',
  'xspecify',
  'fit',
  'ftest',
]);
export const HOOKS = new Set([
  'before',
  'after',
  'beforeEach',
  'afterEach',
  'beforeAll',
  'afterAll',
]);
const MODIFIERS = new Set([
  'only',
  'skip',
  'todo',
  'fixme',
  'concurrent',
  'sequential',
  'shuffle',
  'parallel',
  'serial',
  'failing',
  'fails',
  'fail',
  'slow',
  'each',
  'for',
  'skipIf',
  'runIf',
]);

export interface TestCall {
  kind: 'suite' | 'test' | 'hook';
  /** `it`, `describe`, `beforeEach`, ... */
  name: string;
  modifiers: string[];
  /** The identifier the callee starts at. */
  root: TSESTree.Identifier;
  title: TSESTree.Node | null;
  callback: FunctionNode | null;
}

/** The runner name a root identifier stands for, or null if it is user code. */
function runnerName(
  sourceCode: SourceCode,
  id: TSESTree.Identifier,
): string | null {
  const binding = bindingOf(sourceCode, id);
  if (binding.module !== null) {
    if (!RUNNER_MODULES.has(binding.module)) return null;
    return binding.imported === 'default' || binding.imported === '*'
      ? 'test'
      : binding.imported;
  }
  if (!binding.local) return id.name;
  // `const test = base.extend({})` is still the runner's `test`.
  const init = binding.init;
  if (init?.type !== AST_NODE_TYPES.CallExpression) return null;
  const chain = chainOf(init.callee);
  return chain?.names.at(-1) === 'extend' && chain.root.name !== id.name
    ? runnerName(sourceCode, chain.root)
    : null;
}

/** Is this call the declaration of a suite, a test or a hook? */
export function testCallOf(
  sourceCode: SourceCode,
  node: TSESTree.CallExpression,
): TestCall | null {
  const chain = chainOf(node.callee);
  if (!chain) return null;
  let name = runnerName(sourceCode, chain.root);
  if (name === null) return null;
  const rest = [...chain.names];
  // `test.describe(...)`, `test.beforeEach(...)` (Playwright, node:test).
  if (
    name === 'test' &&
    rest[0] &&
    (SUITES.has(rest[0]) || HOOKS.has(rest[0]) || TESTS.has(rest[0]))
  )
    name = rest.shift() as string;
  const kind = SUITES.has(name)
    ? 'suite'
    : TESTS.has(name)
      ? 'test'
      : HOOKS.has(name)
        ? 'hook'
        : null;
  if (!kind || !rest.every((m) => MODIFIERS.has(m))) return null;
  // `it.each(rows)` alone declares nothing; `it.each(rows)(title, fn)` does.
  const last = rest.at(-1);
  if (
    (last === 'each' || last === 'for') &&
    node.callee.type === AST_NODE_TYPES.MemberExpression
  )
    return null;
  if (
    (last === 'skipIf' || last === 'runIf') &&
    node.callee.type === AST_NODE_TYPES.MemberExpression
  )
    return null;
  const fn = node.arguments.findLast(
    (a) =>
      a.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      a.type === AST_NODE_TYPES.FunctionExpression,
  ) as FunctionNode | undefined;
  return {
    kind,
    name,
    modifiers: rest,
    root: chain.root,
    title: kind === 'hook' ? null : (node.arguments[0] ?? null),
    callback: fn ?? null,
  };
}

/** The text of a string literal or a template without substitutions. */
export function staticString(node: TSESTree.Node | null): string | null {
  if (node?.type === AST_NODE_TYPES.Literal)
    return typeof node.value === 'string' ? node.value : null;
  if (
    node?.type === AST_NODE_TYPES.TemplateLiteral &&
    node.expressions.length === 0
  )
    return node.quasis[0].value.cooked;
  return null;
}

export interface Expectation {
  /** The `expect(...)` call. */
  expectCall: TSESTree.CallExpression;
  actual: TSESTree.Node | null;
  matcher: string;
  matcherNode: TSESTree.Expression | TSESTree.PrivateIdentifier;
  args: TSESTree.CallExpressionArgument[];
  negated: boolean;
  async: 'resolves' | 'rejects' | null;
  /** Every name between `expect(...)` and the matcher call. */
  chain: string[];
}

const EXPECT_MODULES = new Set([...RUNNER_MODULES, 'chai', 'expect']);

/** Is the identifier the assertion library's `expect` (global or imported)? */
export function isExpect(
  sourceCode: SourceCode,
  id: TSESTree.Identifier,
): boolean {
  const binding = bindingOf(sourceCode, id);
  if (binding.module !== null)
    return (
      EXPECT_MODULES.has(binding.module) &&
      (binding.imported === 'expect' || binding.module === 'expect')
    );
  return !binding.local && id.name === 'expect';
}

/** `expect(actual).not.matcher(args)`, read from the matcher call. */
export function expectationOf(
  sourceCode: SourceCode,
  node: TSESTree.CallExpression,
): Expectation | null {
  if (node.callee.type !== AST_NODE_TYPES.MemberExpression) return null;
  const matcher = propertyName(node.callee);
  if (matcher === null) return null;
  const chain: string[] = [];
  let current: TSESTree.Node = node.callee.object;
  for (;;) {
    if (current.type === AST_NODE_TYPES.MemberExpression) {
      const name = propertyName(current);
      if (name === null) return null;
      chain.unshift(name);
      current = current.object;
      continue;
    }
    if (current.type !== AST_NODE_TYPES.CallExpression) return null;
    const callee: TSESTree.Expression = current.callee;
    const root = chainOf(callee);
    if (
      root &&
      isExpect(sourceCode, root.root) &&
      root.names.every((n) => n === 'soft' || n === 'poll' || n === 'element')
    )
      return {
        expectCall: current,
        actual: current.arguments[0] ?? null,
        matcher,
        matcherNode: node.callee.property,
        args: node.arguments,
        negated: chain.includes('not'),
        async: chain.includes('resolves')
          ? 'resolves'
          : chain.includes('rejects')
            ? 'rejects'
            : null,
        chain,
      };
    // A chai chain keeps going through calls: `expect(x).to.be.a('string').and...`
    chain.unshift('()');
    current = callee;
  }
}

const ASSERT_MODULES = new Set([
  'assert',
  'node:assert',
  'assert/strict',
  'node:assert/strict',
  'chai',
  'uvu/assert',
  'power-assert',
]);

export interface AssertCall {
  /** `equal`, `ok`, ...; `ok` for a bare `assert(x)`. */
  method: string;
  library: 'node' | 'chai' | 'uvu' | 'global';
  /** Reached through `strict`, where `equal` means `strictEqual`. */
  strict: boolean;
}

/** `assert(x)`, `assert.equal(a, b)`, `strictEqual(a, b)` imported from assert. */
export function assertCallOf(
  sourceCode: SourceCode,
  node: TSESTree.CallExpression,
): AssertCall | null {
  const chain = chainOf(node.callee);
  if (!chain) return null;
  const binding = bindingOf(sourceCode, chain.root);
  const names = [...chain.names];
  const { module } = binding;
  if (module !== null) {
    if (!ASSERT_MODULES.has(module)) return null;
    if (module === 'chai' && binding.imported !== 'assert') {
      if (names.shift() !== 'assert') return null;
    } else if (!['default', '*', 'assert', 'strict'].includes(binding.imported))
      names.unshift(binding.imported);
  } else if (binding.local || chain.root.name !== 'assert') return null;
  let strict = !!module?.endsWith('/strict') || binding.imported === 'strict';
  if (names[0] === 'strict') {
    names.shift();
    strict = true;
  }
  if (names.length > 1) return null;
  return {
    strict,
    method: names[0] ?? 'ok',
    library:
      module === null
        ? 'global'
        : module === 'chai'
          ? 'chai'
          : module === 'uvu/assert'
            ? 'uvu'
            : 'node',
  };
}

/** Does the file import or require one of these modules? */
export function importsAny(
  program: TSESTree.Program,
  modules: ReadonlySet<string>,
): boolean {
  return program.body.some((statement) => {
    if (statement.type === AST_NODE_TYPES.ImportDeclaration)
      return modules.has(statement.source.value);
    if (statement.type === AST_NODE_TYPES.VariableDeclaration)
      return statement.declarations.some((d) =>
        modules.has(requiredModule(d.init) ?? ''),
      );
    if (statement.type === AST_NODE_TYPES.ExpressionStatement)
      return modules.has(requiredModule(statement.expression) ?? '');
    return false;
  });
}

/** The closest enclosing function, or null at module level. */
export function enclosingFunction(node: TSESTree.Node): FunctionNode | null {
  for (let current = node.parent; current; current = current.parent)
    if (isFunction(current)) return current;
  return null;
}

/** The test, suite or hook whose callback this function is. */
export function testCallOwning(
  sourceCode: SourceCode,
  fn: FunctionNode,
): TestCall | null {
  const parent = fn.parent;
  if (parent?.type !== AST_NODE_TYPES.CallExpression) return null;
  const call = testCallOf(sourceCode, parent);
  return call?.callback === fn ? call : null;
}

/** A `const` initializer, or the expression itself. */
export function resolveValue(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): TSESTree.Node {
  const value = unwrapTypeSyntax(node);
  if (value.type !== AST_NODE_TYPES.Identifier) return value;
  const { init } = bindingOf(sourceCode, value);
  return init ? unwrapTypeSyntax(init) : value;
}

/** The local function a call runs, when it is declared in this file. */
export function localFunction(
  sourceCode: SourceCode,
  callee: TSESTree.Node,
): FunctionNode | null {
  if (callee.type !== AST_NODE_TYPES.Identifier) return null;
  const def = findVariable(sourceCode, callee)?.defs[0];
  if (def?.type === 'FunctionName') return def.node as FunctionNode;
  const { init } = bindingOf(sourceCode, callee);
  return isFunction(init) ? init : null;
}

/** Visit the node and everything below it until `visit` returns true. */
export function some(
  sourceCode: SourceCode,
  node: TSESTree.Node,
  visit: (child: TSESTree.Node) => boolean,
): boolean {
  if (visit(node)) return true;
  const keys = sourceCode.visitorKeys[node.type] as string[];
  const record = node as unknown as Record<string, unknown>;
  return keys.some((key) =>
    [record[key]]
      .flat()
      .some((child) => !!child && some(sourceCode, child as never, visit)),
  );
}

/** Structural equality by tokens: `a . b` equals `a.b`. */
export const sameTokens = (
  sourceCode: SourceCode,
  a: TSESTree.Node,
  b: TSESTree.Node,
): boolean => {
  const read = (n: TSESTree.Node): string =>
    JSON.stringify(sourceCode.getTokens(n).map((t) => t.value));
  return read(a) === read(b);
};

/** The table of `it.each(table)(title, fn)` / `test.for(table)(title, fn)`. */
export function datasetOf(
  sourceCode: SourceCode,
  node: TSESTree.CallExpression,
): TSESTree.Expression | null {
  const table = node.callee;
  if (table.type !== AST_NODE_TYPES.CallExpression || node.arguments.length < 2)
    return null;
  const each = table.callee;
  if (
    each.type !== AST_NODE_TYPES.MemberExpression ||
    // @vocabulary Jest and Vitest table APIs
    !['each', 'for'].includes(propertyName(each) as string) ||
    !testCallOf(sourceCode, node)
  )
    return null;
  const [dataset] = table.arguments;
  if (!dataset || dataset.type === AST_NODE_TYPES.SpreadElement) return null;
  const value = unwrapTypeSyntax(dataset) as TSESTree.Expression;
  return value;
}

/** Direct child nodes, in source order. */
export function children(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): TSESTree.Node[] {
  const record = node as unknown as Record<string, unknown>;
  return (sourceCode.visitorKeys[node.type] as string[])
    .flatMap((key) => record[key] as TSESTree.Node | TSESTree.Node[] | null)
    .filter((child): child is TSESTree.Node => !!child);
}
