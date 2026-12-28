/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/** ESLint Rule: no-invalid-argument-count. Built-ins with a fixed arity, and local functions given more arguments than they take. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import {
  CALL_ARITY,
  CONSTRUCTOR_ARITY,
  type Arity,
} from '../../lib/builtin-arity';

type MessageIds = 'argumentCount';
type RuleOptions = [];
type Call = TSESTree.CallExpression | TSESTree.NewExpression;
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-invalid-argument-count.md';
const GLOBAL_OBJECTS = new Set(['global', 'globalThis', 'self', 'window']);

const plural = (count: number) =>
  `${count} ${count === 1 ? 'argument' : 'arguments'}`;

function describe({ min, max, counts }: Arity): string {
  if (counts) return counts.map(plural).join(' or ');
  if (min === max) return plural(min);
  if (min === 0) return `at most ${plural(max)}`;
  return max === Infinity
    ? `at least ${plural(min)}`
    : `between ${min} and ${plural(max)}`;
}

export const noInvalidArgumentCount = createRule<RuleOptions, MessageIds>({
  name: 'no-invalid-argument-count',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow calling a function with a number of arguments it does not take',
    },
    messages: {
      argumentCount: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Wrong argument count',
        description: 'This takes {{expected}} and gets {{actual}}',
        severity: 'MEDIUM',
        fix: 'Pass the arguments the signature declares',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `Math.abs` for `Math.abs`, `Math['abs']` and `globalThis.Math.abs`, when the root is the global. */
    const builtinPath = (callee: TSESTree.Node): string | null => {
      const parts: string[] = [];
      // `new (globalThis?.Set)(…)` wraps the path in a chain.
      const bare = (n: TSESTree.Node) =>
        unwrapTypeSyntax(
          n.type === AST_NODE_TYPES.ChainExpression ? n.expression : n,
        );
      let node = bare(callee);
      while (node.type === AST_NODE_TYPES.MemberExpression) {
        const name = propertyName(node);
        if (name === null) return null;
        parts.unshift(name);
        node = bare(node.object);
      }
      if (
        node.type !== AST_NODE_TYPES.Identifier ||
        !isGlobalReference(node, context.sourceCode)
      )
        return null;
      parts.unshift(node.name);
      while (parts.length > 1 && GLOBAL_OBJECTS.has(parts[0] as string))
        parts.shift();
      return parts.join('.');
    };

    /** The binding `id` really reads: a default parameter and a `switch` discriminant cannot see the block they head. */
    const visibleVariable = (id: TSESTree.Identifier) => {
      let variable = variableOf(id, context.sourceCode);
      const hidden = (declared: TSESTree.Node) => {
        for (
          let child = declared, parent = declared.parent;
          parent;
          child = parent, parent = parent.parent
        ) {
          // a `case` declaration is not visible in the `switch` discriminant
          const head =
            parent.type === AST_NODE_TYPES.SwitchStatement &&
            child.type === AST_NODE_TYPES.SwitchCase
              ? parent.discriminant
              : null;
          if (
            head &&
            head.range[0] <= id.range[0] &&
            id.range[1] <= head.range[1]
          )
            return parent;
        }
        return null;
      };
      let owner: TSESTree.Node | null;
      while (variable?.defs[0] && (owner = hidden(variable.defs[0].name))) {
        let scope = context.sourceCode.getScope(owner).upper;
        while (scope && !scope.set.has(id.name)) scope = scope.upper;
        variable = scope?.set.get(id.name);
      }
      return variable;
    };

    /**
     * Parameters of the signature this call is checked against, when the file
     * fixes which one that is: an assertion or annotation first, else the function.
     */
    const parametersOf = (
      node: TSESTree.CallExpression,
    ): TSESTree.Node[] | null => {
      let current: TSESTree.Node = node.callee;
      const seen = new Set<TSESTree.Node>();
      // a loop, not recursion: alias chains are user-sized
      while (!seen.has(current)) {
        seen.add(current);
        switch (current.type) {
          case AST_NODE_TYPES.TSAsExpression:
          case AST_NODE_TYPES.TSTypeAssertion:
          case AST_NODE_TYPES.TSTypeAliasDeclaration:
            current = current.typeAnnotation;
            break;
          case AST_NODE_TYPES.TSSatisfiesExpression:
          case AST_NODE_TYPES.TSNonNullExpression:
          case AST_NODE_TYPES.TSInstantiationExpression:
          case AST_NODE_TYPES.ChainExpression:
            current = current.expression;
            break;
          case AST_NODE_TYPES.TSFunctionType:
            return current.params;
          case AST_NODE_TYPES.TSTypeQuery:
            current = current.exprName;
            break;
          case AST_NODE_TYPES.TSTypeReference:
            current = current.typeName;
            break;
          case AST_NODE_TYPES.Identifier: {
            const variable = visibleVariable(current);
            if (variable?.defs.length !== 1) return null;
            const [definition] = variable.defs;
            const annotation =
              definition?.type === 'Variable' &&
              definition.node.id.type === AST_NODE_TYPES.Identifier
                ? definition.node.id.typeAnnotation
                : undefined;
            if (annotation) {
              current = annotation.typeAnnotation;
              break;
            }
            if (
              variable.references.some(
                (r) =>
                  r.isWrite() &&
                  r.identifier.range[0] !== definition!.name.range[0],
              )
            )
              return null;
            if (
              definition?.type === 'FunctionName' ||
              definition?.type === 'Type'
            ) {
              current = definition.node as TSESTree.Node;
            } else if (
              definition?.type === 'Variable' &&
              definition.node.id.type === AST_NODE_TYPES.Identifier &&
              definition.node.init
            ) {
              current = definition.node.init;
            } else {
              return null;
            }
            break;
          }
          case AST_NODE_TYPES.FunctionDeclaration:
          case AST_NODE_TYPES.FunctionExpression:
            return context.sourceCode.getScope(current).set.get('arguments')
              ?.references.length
              ? null
              : current.params;
          case AST_NODE_TYPES.ArrowFunctionExpression:
            return current.params;
          default:
            return null;
        }
      }
      return null;
    };

    const report = (node: Call, expected: string, actual: string) =>
      context.report({
        node: node.callee,
        messageId: 'argumentCount',
        data: { expected, actual },
      });

    const check = (node: Call) => {
      const given = node.arguments.filter(
        (a) => a.type !== AST_NODE_TYPES.SpreadElement,
      ).length;
      const hasSpread = given !== node.arguments.length;
      const path = builtinPath(node.callee);
      const table =
        node.type === AST_NODE_TYPES.NewExpression
          ? CONSTRUCTOR_ARITY
          : CALL_ARITY;
      const arity = path === null ? undefined : table.get(path);
      if (arity) {
        const invalid = hasSpread
          ? given > arity.max
          : arity.counts
            ? !arity.counts.includes(given)
            : given < arity.min || given > arity.max;
        if (invalid)
          report(
            node,
            describe(arity),
            hasSpread ? `at least ${plural(given)}` : plural(given),
          );
        return;
      }
      if (node.type === AST_NODE_TYPES.NewExpression || hasSpread) return;
      const parameters = parametersOf(node);
      if (!parameters || parameters.at(-1)?.type === AST_NODE_TYPES.RestElement)
        return;
      const [first] = parameters;
      const takesThis =
        first?.type === AST_NODE_TYPES.Identifier && first.name === 'this';
      const max = parameters.length - (takesThis ? 1 : 0);
      if (given > max)
        report(
          node,
          max === 0 ? plural(0) : `at most ${plural(max)}`,
          plural(given),
        );
    };

    return { CallExpression: check, NewExpression: check };
  },
});
