/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-set-construction
 * `new Set(a.union(b))` wraps a set that is already new, and
 * `a.union(new Set(b))` or `new Set(a).union(b)` builds a set the method did
 * not need. Only values that are provably the global `Set` / `Map` count.
 * Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  objectKeyName,
  propertyName,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessSet';
type RuleOptions = [];
type Kind = 'Set' | 'Map' | undefined;

const RETURNS_SET = new Set([
  'union',
  'intersection',
  'difference',
  'symmetricDifference',
]);
const SET_METHODS = new Set([
  ...RETURNS_SET,
  'isSubsetOf',
  'isSupersetOf',
  'isDisjointFrom',
]);

/** `receiver.name(oneArgument)` with no optional chain. */
function methodCall(
  node: TSESTree.Node,
  names: ReadonlySet<string>,
  arity: number,
): { receiver: TSESTree.Expression; method: string } | undefined {
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.optional ||
    node.arguments.length !== arity ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression ||
    node.callee.optional ||
    node.callee.computed
  )
    return undefined;
  const method = propertyName(node.callee);
  return method && names.has(method)
    ? { receiver: node.callee.object, method }
    : undefined;
}

const KEYS = new Set(['keys', 'values']);

export const noUselessSetConstruction = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-set-construction',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-set-construction.md',
      description: 'Disallow constructing a `Set` around `Set` methods',
    },
    messages: {
      uselessSet: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless Set construction',
        description: 'This `new Set()` is not needed for `Set#{{method}}()`',
        severity: 'LOW',
        fix: 'Use the value directly',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-set-construction.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `Set<…>`, `ReadonlyMap<…>` and unions of one kind, unless redeclared. */
    function kindOfType(type: TSESTree.TypeNode | undefined): Kind {
      if (type?.type === AST_NODE_TYPES.TSUnionType) {
        const [first, ...others] = type.types.map(kindOfType);
        return others.every((other) => other === first) ? first : undefined;
      }
      if (
        type?.type !== AST_NODE_TYPES.TSTypeReference ||
        type.typeName.type !== AST_NODE_TYPES.Identifier ||
        !isGlobalReference(type.typeName, context.sourceCode)
      )
        return undefined;
      const name = type.typeName.name.replace(/^Readonly/, '');
      return name === 'Set' || name === 'Map' ? name : undefined;
    }

    /** The annotation a name, or a property of an annotated name, declares. */
    function typeOf(node: TSESTree.Node): TSESTree.TypeNode | undefined {
      if (node.type === AST_NODE_TYPES.Identifier) {
        const def = variableOf(node, context.sourceCode)?.defs[0];
        const name = def?.name as TSESTree.Identifier | undefined;
        return name?.typeAnnotation?.typeAnnotation;
      }
      if (node.type !== AST_NODE_TYPES.MemberExpression) return undefined;
      const object = typeOf(node.object);
      if (object?.type !== AST_NODE_TYPES.TSTypeLiteral) return undefined;
      const member = object.members.find(
        (item): item is TSESTree.TSPropertySignature =>
          item.type === AST_NODE_TYPES.TSPropertySignature &&
          objectKeyName(item as never) === propertyName(node),
      );
      return member?.typeAnnotation?.typeAnnotation;
    }

    /** `const [item] = source` where `source: Set<X>` or `X[]` makes `item: X`. */
    function elementType(
      pattern: TSESTree.Node,
      source: TSESTree.Expression,
    ): TSESTree.TypeNode | undefined {
      if (pattern.parent?.type !== AST_NODE_TYPES.ArrayPattern)
        return undefined;
      const type = typeOf(source);
      if (type?.type === AST_NODE_TYPES.TSArrayType) return type.elementType;
      return type?.type === AST_NODE_TYPES.TSTypeReference &&
        /^(?:Readonly)?(?:Set|Array)$/.test(
          context.sourceCode.getText(type.typeName),
        )
        ? type.typeArguments?.params[0]
        : undefined;
    }

    /** The global `Set` / `Map` that `node` provably is. */
    function kindOf(node: TSESTree.Node, seen = new Set<unknown>()): Kind {
      switch (node.type) {
        case AST_NODE_TYPES.NewExpression: {
          const { callee } = node;
          return callee.type === AST_NODE_TYPES.Identifier &&
            (callee.name === 'Set' || callee.name === 'Map') &&
            isGlobalReference(callee, context.sourceCode)
            ? callee.name
            : undefined;
        }
        case AST_NODE_TYPES.TSAsExpression:
        case AST_NODE_TYPES.TSSatisfiesExpression:
        case AST_NODE_TYPES.TSTypeAssertion:
          return (
            kindOfType(node.typeAnnotation) ?? kindOf(node.expression, seen)
          );
        case AST_NODE_TYPES.TSNonNullExpression:
          return kindOf(node.expression, seen);
        case AST_NODE_TYPES.ConditionalExpression: {
          const kind = kindOf(node.consequent, new Set(seen));
          return kind === kindOf(node.alternate, seen) ? kind : undefined;
        }
        case AST_NODE_TYPES.CallExpression: {
          const call = methodCall(node, RETURNS_SET, 1);
          return call && kindOf(call.receiver, seen) === 'Set'
            ? 'Set'
            : undefined;
        }
        case AST_NODE_TYPES.MemberExpression: {
          const { object } = node;
          if (object.type !== AST_NODE_TYPES.ObjectExpression)
            return kindOfType(typeOf(node));
          const property = object.properties.find(
            (item): item is TSESTree.Property =>
              item.type === AST_NODE_TYPES.Property &&
              objectKeyName(item) === propertyName(node),
          );
          return property && kindOf(property.value, seen);
        }
        case AST_NODE_TYPES.Identifier: {
          const variable = variableOf(node, context.sourceCode);
          if (!variable || seen.has(variable) || variable.defs.length !== 1)
            return undefined;
          seen.add(variable);
          const [def] = variable.defs;
          const annotated = typeOf(node);
          if (annotated) return kindOfType(annotated);
          if (
            def.node.type !== AST_NODE_TYPES.VariableDeclarator ||
            def.node.parent.kind !== 'const' ||
            !def.node.init
          )
            return undefined;
          return def.node.id === def.name
            ? kindOf(def.node.init, seen)
            : kindOfType(elementType(def.name, def.node.init));
        }
        default:
          return undefined;
      }
    }

    /** What `new Set(argument)` would iterate, if the method can take it as is. */
    function collectionIn(argument: TSESTree.Node): TSESTree.Node | undefined {
      if (kindOf(argument) === 'Set') return argument;
      const call = methodCall(argument, KEYS, 0);
      if (!call) return undefined;
      const kind = kindOf(call.receiver);
      return kind === 'Set' ||
        (kind === 'Map' &&
          propertyName(
            (argument as TSESTree.CallExpression)
              .callee as TSESTree.MemberExpression,
          ) === 'keys')
        ? call.receiver
        : undefined;
    }

    /** The `Set` method this construction is pointless for. */
    function uselessFor(node: TSESTree.NewExpression): string | undefined {
      const argument = node.arguments[0] as TSESTree.Expression;
      const wrapped = methodCall(argument, RETURNS_SET, 1);
      if (wrapped && kindOf(wrapped.receiver) === 'Set') return wrapped.method;

      const { parent } = node;
      // `set.union(new Set(x))`
      const outer = methodCall(parent, SET_METHODS, 1);
      if (
        outer &&
        (parent as TSESTree.CallExpression).arguments[0] === node &&
        kindOf(outer.receiver) === 'Set'
      )
        return collectionIn(argument) ? outer.method : undefined;

      // `new Set(set).union(other)`
      if (
        parent.type !== AST_NODE_TYPES.MemberExpression ||
        parent.object !== node
      )
        return undefined;
      const call = methodCall(parent.parent, SET_METHODS, 1);
      if (!call || call.receiver !== node) return undefined;
      const [other] = (parent.parent as TSESTree.CallExpression).arguments;
      // A call as `other` could mutate the original before the method runs.
      const source = collectionIn(argument);
      return source &&
        kindOf(source) === 'Set' &&
        (other.type === AST_NODE_TYPES.Identifier ||
          other.type === AST_NODE_TYPES.ConditionalExpression) &&
        kindOf(other)
        ? call.method
        : undefined;
    }

    return {
      NewExpression(node: TSESTree.NewExpression) {
        if (node.arguments.length !== 1 || node.typeArguments) return;
        if (kindOf(node) !== 'Set') return;
        const method = uselessFor(node);
        if (method)
          context.report({ node, messageId: 'uselessSet', data: { method } });
      },
    };
  },
});
