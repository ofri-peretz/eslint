/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-parameters
 * A parameter that receives the same literal at every call is a constant in
 * disguise. The rule only judges a function it can see every call of: a
 * `function` declaration or a `const` bound to a function or arrow function,
 * not exported, whose every reference is a direct `f(...)` call from outside
 * itself. It says nothing if the function is passed on, exported, called with
 * `?.`, recursive, uses `arguments`, is a type predicate, or the file calls
 * `eval`. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  staticString,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'sameValue' | 'neverPassed';
type RuleOptions = [{ minimumCallCount?: number }?];
type Scope = TSESLint.Scope.Scope;
type FunctionLike =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-parameters.md';

interface Candidate {
  /** The node that declares the binding: the function itself or its declarator. */
  declaration: TSESTree.FunctionDeclaration | TSESTree.VariableDeclarator;
  fn: FunctionLike;
  id: TSESTree.Identifier;
}

/** Builtins sit in the global scope with no definitions. */
function isGlobalName(scope: Scope, name: string): boolean {
  for (let s: Scope | null = scope; s; s = s.upper) {
    const variable = s.set.get(name);
    if (variable && variable.defs.length > 0) return false;
  }
  return true;
}

/**
 * What an argument is, as a comparable key, or `null` if it is not a static
 * value. A missing argument is `undefined`, same as passing it.
 */
function valueKey(
  arg: TSESTree.CallExpressionArgument | undefined,
  scope: Scope,
): string | null {
  if (arg === undefined) return 'undefined';
  const text = staticString(arg);
  if (text !== null) return `string:${text}`;
  if (arg.type === AST_NODE_TYPES.Literal)
    return 'regex' in arg ? null : `${typeof arg.value}:${String(arg.value)}`;
  return arg.type === AST_NODE_TYPES.Identifier &&
    arg.name === 'undefined' &&
    isGlobalName(scope, 'undefined')
    ? 'undefined'
    : null;
}

/** Every call of the function, or `null` if it is used in any other way. */
function directCalls(
  variable: TSESLint.Scope.Variable,
  id: TSESTree.Identifier,
  fn: FunctionLike,
): TSESTree.CallExpression[] | null {
  const calls: TSESTree.CallExpression[] = [];
  for (const reference of variable.references) {
    if (reference.identifier === id) continue;
    const call = reference.identifier.parent;
    if (
      call.type !== AST_NODE_TYPES.CallExpression ||
      call.callee !== reference.identifier ||
      call.optional ||
      (call.range[0] >= fn.range[0] && call.range[1] <= fn.range[1])
    )
      return null;
    calls.push(call);
  }
  return calls;
}

export const noUnnecessaryParameters = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-parameters',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow a parameter that receives the same literal at every call of a local function',
    },
    messages: {
      sameValue: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary parameter',
        description:
          'Parameter "{{name}}" of "{{fn}}" is always {{value}} at its {{count}} calls',
        severity: 'LOW',
        fix: 'Replace the parameter with the value inside the function',
        documentationLink: DOC,
      }),
      neverPassed: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary parameter',
        description:
          'Parameter "{{name}}" of "{{fn}}" is always undefined at its {{count}} calls',
        severity: 'LOW',
        fix: 'Remove the parameter',
        documentationLink: DOC,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { minimumCallCount: { type: 'integer', minimum: 1 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ minimumCallCount: 2 }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let candidates: Candidate[] = [];
    let hasEval = false;

    return {
      before() {
        candidates = [];
        hasEval = false;
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type === AST_NODE_TYPES.Identifier &&
          node.callee.name === 'eval'
        )
          hasEval = true;
      },
      FunctionDeclaration(node: TSESTree.FunctionDeclaration) {
        if (
          !node.id ||
          node.parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
          node.parent.type === AST_NODE_TYPES.ExportDefaultDeclaration
        )
          return;
        candidates.push({ declaration: node, fn: node, id: node.id });
      },
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        const { init } = node;
        if (
          node.id.type !== AST_NODE_TYPES.Identifier ||
          node.parent.kind !== 'const' ||
          node.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration
        )
          return;
        if (
          init?.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
          init?.type !== AST_NODE_TYPES.FunctionExpression
        )
          return;
        candidates.push({ declaration: node, fn: init, id: node.id });
      },
      'Program:exit'() {
        if (hasEval) return;
        const { sourceCode } = context;
        const minimum = context.options[0]?.minimumCallCount ?? 2;
        for (const { declaration, fn, id } of candidates) {
          const variable = sourceCode
            .getDeclaredVariables(declaration)
            .find((v) => v.identifiers.includes(id)) as TSESLint.Scope.Variable;
          // A top-level binding of a script is global: other scripts may call it.
          if (variable.defs.length !== 1 || variable.scope.upper === null)
            continue;
          const calls = directCalls(variable, id, fn);
          if (!calls || calls.length < minimum) continue;
          // `arguments` reads parameters by position, `x is T` names one, and a
          // TypeScript `this` parameter shifts every index by one.
          if (
            fn.params.some(
              (p) => p.type === AST_NODE_TYPES.Identifier && p.name === 'this',
            ) ||
            sourceCode.getScope(fn).set.get('arguments')?.references.length ||
            fn.returnType?.typeAnnotation.type ===
              AST_NODE_TYPES.TSTypePredicate
          )
            continue;
          fn.params.forEach((param, index) => {
            if (param.type !== AST_NODE_TYPES.Identifier) return;
            const keys = calls.map((call) =>
              call.arguments
                .slice(0, index + 1)
                .some((a) => a.type === AST_NODE_TYPES.SpreadElement)
                ? null
                : valueKey(call.arguments[index], sourceCode.getScope(call)),
            );
            if (keys[0] === null || !keys.every((key) => key === keys[0]))
              return;
            const first = calls[0].arguments[index];
            context.report({
              node: param,
              messageId: keys[0] === 'undefined' ? 'neverPassed' : 'sameValue',
              data: {
                name: param.name,
                fn: id.name,
                count: String(calls.length),
                value: first ? sourceCode.getText(first) : '',
              },
            });
          });
        }
      },
    };
  },
});
