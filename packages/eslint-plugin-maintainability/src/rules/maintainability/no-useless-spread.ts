/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-spread
 * A spread that only builds a copy nobody keeps: a literal spread into a
 * literal of the same kind, an array spread into a call that takes any
 * iterable, or a spread that clones an array which was just created. Spreading
 * into `new Set(...x)` and friends is reported too: they take one iterable.
 * `for (x of [...set])` stays when the loop body touches `set`, because the
 * copy is then what keeps the iteration stable. Report-only.
 */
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
  objectKeyName,
} from '@interlace/eslint-devkit';

type MessageIds =
  | 'spreadLiteral'
  | 'spreadIterable'
  | 'spreadArguments'
  | 'cloneArray';
type RuleOptions = [];

const COLLECTIONS = new Set(['Map', 'WeakMap', 'Set', 'WeakSet']);
const TYPED_ARRAYS = [
  'Int8Array',
  'Uint8Array',
  'Uint8ClampedArray',
  'Int16Array',
  'Uint16Array',
  'Int32Array',
  'Uint32Array',
  'Float16Array',
  'Float32Array',
  'Float64Array',
  'BigInt64Array',
  'BigUint64Array',
];
const ITERABLE_TAKERS: Record<string, ReadonlySet<string>> = {
  Promise: new Set(['all', 'allSettled', 'any', 'race']),
  Object: new Set(['fromEntries']),
  ...Object.fromEntries(
    ['Array', ...TYPED_ARRAYS].map((name) => [name, new Set(['from'])]),
  ),
};
/** Returns a new array from an array; a string or typed array has these too. */
const ARRAY_MAPPING = new Set(['filter', 'flatMap', 'map']);
const ARRAY_COPYING = new Set([
  'concat',
  'flat',
  'slice',
  'splice',
  'toReversed',
  'toSorted',
  'toSpliced',
  'with',
]);
const NON_ARRAY_VALUES = new Set<string>([
  AST_NODE_TYPES.ObjectExpression,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.ClassExpression,
  AST_NODE_TYPES.TemplateLiteral,
  AST_NODE_TYPES.Literal,
]);

/** `[...x]`, the whole literal being one spread. */
function soleSpread(
  node: TSESTree.ArrayExpression,
): TSESTree.Expression | undefined {
  if (node.elements.length !== 1) return undefined;
  const [element] = node.elements;
  return element?.type === AST_NODE_TYPES.SpreadElement
    ? element.argument
    : undefined;
}

const hasProtoKey = (node: TSESTree.ObjectExpression): boolean =>
  node.properties.some(
    (property) =>
      property.type === AST_NODE_TYPES.Property &&
      !property.computed &&
      !property.shorthand &&
      objectKeyName(property) === '__proto__',
  );

export const noUselessSpread = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-spread',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-spread.md',
      description: 'Disallow spreads that only build a throwaway copy',
    },
    messages: {
      spreadLiteral: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless spread',
        description:
          'Spreading a literal into {{into}} is the same as writing its items there',
        severity: 'LOW',
        fix: 'Write the items directly',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-spread.md',
      }),
      spreadIterable: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless spread',
        description:
          '{{into}} accepts any iterable, so the array copy is unnecessary',
        severity: 'LOW',
        fix: 'Pass the iterable itself',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-spread.md',
      }),
      spreadArguments: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless spread',
        description:
          '{{into}} takes one iterable; spreading passes only its first item',
        severity: 'LOW',
        fix: 'Pass the iterable itself',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-spread.md',
      }),
      cloneArray: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless spread',
        description: 'This expression already returns a new array',
        severity: 'LOW',
        fix: 'Remove the `[...]` wrapper',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-spread.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const globalName = (node: TSESTree.Node): string | undefined =>
      node.type === AST_NODE_TYPES.Identifier &&
      isGlobalReference(node, context.sourceCode)
        ? node.name
        : undefined;

    /** The declared type of a name, and the value a `const` gives it. */
    function declared(node: TSESTree.Node): {
      type?: TSESTree.TypeNode;
      init?: TSESTree.Expression;
    } {
      if (node.type !== AST_NODE_TYPES.Identifier) return {};
      const def = variableOf(node, context.sourceCode)?.defs[0];
      const name = def?.name as TSESTree.Identifier | undefined;
      // A rest parameter carries its annotation on the `...name` around it.
      const rest =
        name?.parent.type === AST_NODE_TYPES.RestElement
          ? name.parent
          : undefined;
      return {
        type: (name?.typeAnnotation ?? rest?.typeAnnotation)?.typeAnnotation,
        init:
          def?.node.type === AST_NODE_TYPES.VariableDeclarator &&
          def.node.parent.kind === 'const' &&
          def.node.id === def.name
            ? (def.node.init ?? undefined)
            : undefined,
      };
    }

    const isArrayType = (type: TSESTree.TypeNode): boolean =>
      type.type === AST_NODE_TYPES.TSArrayType ||
      type.type === AST_NODE_TYPES.TSTupleType ||
      (type.type === AST_NODE_TYPES.TSTypeReference &&
        /^(?:Readonly)?Array$/.test(context.sourceCode.getText(type.typeName)));

    /** An array literal, or a name declared or bound as one. */
    function isArray(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw) as TSESTree.Node;
      if (node.type === AST_NODE_TYPES.ArrayExpression) return true;
      const { type, init } = declared(node);
      return type
        ? isArrayType(type)
        : init?.type === AST_NODE_TYPES.ArrayExpression;
    }

    /** Evidence that `node` is something else with array-like method names. */
    function isKnownNonArray(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw) as TSESTree.Node;
      if (NON_ARRAY_VALUES.has(node.type)) return true;
      if (node.type === AST_NODE_TYPES.NewExpression)
        return globalName(node.callee) !== 'Array';
      if (node.type === AST_NODE_TYPES.CallExpression)
        return (
          node.callee.type === AST_NODE_TYPES.MemberExpression &&
          (TYPED_ARRAYS.includes(globalName(node.callee.object) ?? '') ||
            isKnownNonArray(node.callee.object))
        );
      const { type, init } = declared(node);
      if (type) return !isArrayType(type);
      return !!init && isKnownNonArray(init);
    }

    /** Does evaluating `node` always hand back an array nobody else holds? */
    function isFreshArray(node: TSESTree.Node): boolean {
      if (node.type === AST_NODE_TYPES.NewExpression)
        return globalName(node.callee) === 'Array';
      if (node.type === AST_NODE_TYPES.AwaitExpression) {
        const call = node.argument;
        return (
          call.type === AST_NODE_TYPES.CallExpression &&
          call.arguments.length === 1 &&
          call.callee.type === AST_NODE_TYPES.MemberExpression &&
          globalName(call.callee.object) === 'Promise' &&
          // @vocabulary ECMAScript Promise combinators
          ['all', 'allSettled'].includes(propertyName(call.callee) ?? '')
        );
      }
      if (node.type !== AST_NODE_TYPES.CallExpression || node.optional)
        return false;
      const { callee } = node;
      if (callee.type !== AST_NODE_TYPES.MemberExpression || callee.optional)
        return false;
      const method = propertyName(callee) ?? '';
      const owner = globalName(callee.object);
      if (owner === 'Object')
        return (
          node.arguments.length === 1 &&
          (method === 'keys' || method === 'values')
        );
      if (owner === 'Array') return method === 'from' || method === 'of';
      // `String#split`, unless the receiver is declared as something else.
      if (method === 'split') {
        const { type } = declared(callee.object);
        return !type || type.type === AST_NODE_TYPES.TSStringKeyword;
      }
      if (ARRAY_MAPPING.has(method))
        return isArray(callee.object) || isFreshArray(callee.object);
      return (
        ARRAY_COPYING.has(method) &&
        owner !== 'Iterator' &&
        !isKnownNonArray(callee.object)
      );
    }

    const isOnly = (
      args: TSESTree.CallExpressionArgument[],
      node: TSESTree.Node,
    ): boolean => args.length === 1 && args[0] === node;

    /** The name the consumer of an iterable goes by, if `node` is one. */
    function iterableTaker(node: TSESTree.ArrayExpression): string | undefined {
      const { parent } = node;
      if (parent.type === AST_NODE_TYPES.NewExpression) {
        const name = globalName(parent.callee);
        return name && COLLECTIONS.has(name) && isOnly(parent.arguments, node)
          ? `new ${name}()`
          : undefined;
      }
      if (parent.type === AST_NODE_TYPES.CallExpression) {
        const { callee } = parent;
        if (
          parent.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return undefined;
        const owner = globalName(callee.object);
        const method = propertyName(callee) ?? '';
        return owner &&
          ITERABLE_TAKERS[owner]?.has(method) &&
          isOnly(parent.arguments, node)
          ? `${owner}.${method}()`
          : undefined;
      }
      if (parent.type === AST_NODE_TYPES.YieldExpression)
        return parent.delegate ? '`yield*`' : undefined;
      if (
        parent.type !== AST_NODE_TYPES.ForOfStatement ||
        parent.right !== node
      )
        return undefined;
      const source = unwrapTypeSyntax(soleSpread(node)!) as TSESTree.Node;
      let root = source;
      while (root.type === AST_NODE_TYPES.MemberExpression) root = root.object;
      if (root.type === AST_NODE_TYPES.CallExpression) return '`for…of`';
      const body = context.sourceCode.getTokens(parent.body);
      const name = context.sourceCode.getFirstToken(root)!.value;
      return body.some((token) => token.value === name)
        ? undefined
        : '`for…of`';
    }

    const report = (
      node: TSESTree.Node,
      messageId: MessageIds,
      into?: string,
    ): void => context.report({ node, messageId, data: { into } });

    return {
      SpreadElement(node: TSESTree.SpreadElement) {
        const { argument, parent } = node;
        if (
          argument.type === AST_NODE_TYPES.ObjectExpression &&
          parent.type === AST_NODE_TYPES.ObjectExpression
        ) {
          // Flattening a method changes what its `super` refers to.
          const usesSuper = context.sourceCode
            .getTokens(argument)
            .some(
              (token) => token.type === 'Keyword' && token.value === 'super',
            );
          if (!hasProtoKey(argument) && !usesSuper)
            report(argument, 'spreadLiteral', 'an object literal');
          return;
        }
        if (argument.type !== AST_NODE_TYPES.ArrayExpression) return;
        if (parent.type === AST_NODE_TYPES.ArrayExpression)
          report(argument, 'spreadLiteral', 'an array literal');
        else if (parent.type !== AST_NODE_TYPES.ObjectExpression)
          report(argument, 'spreadLiteral', 'an argument list');
      },

      /** `new Set(...x)` passes the first item of `x`, not `x`. */
      NewExpression(node: TSESTree.NewExpression) {
        const name = globalName(node.callee);
        if (!name || !COLLECTIONS.has(name) || node.arguments.length !== 1)
          return;
        const [first] = node.arguments;
        // A literal argument is already reported by `SpreadElement`.
        if (
          first.type === AST_NODE_TYPES.SpreadElement &&
          first.argument.type !== AST_NODE_TYPES.ArrayExpression
        )
          report(first, 'spreadArguments', `new ${name}()`);
      },

      ArrayExpression(node: TSESTree.ArrayExpression) {
        const spread = soleSpread(node);
        // A literal argument is already reported by `SpreadElement`.
        if (!spread || spread.type === AST_NODE_TYPES.ArrayExpression) return;
        if (isFreshArray(spread)) {
          report(node, 'cloneArray');
          return;
        }
        const into = iterableTaker(node);
        if (into) report(node, 'spreadIterable', into);
      },

      /** `Object.assign(target, { ...a, ...b })`: pass `a, b`. */
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'assign' ||
          globalName(callee.object) !== 'Object'
        )
          return;
        // A spread before the object could leave it as the target.
        const target = node.arguments.findIndex(
          (item) => item.type !== AST_NODE_TYPES.SpreadElement,
        );
        if (target === -1) return;
        for (const argument of node.arguments.slice(target + 1)) {
          if (
            argument.type === AST_NODE_TYPES.ObjectExpression &&
            argument.properties.length > 0 &&
            argument.properties.every(
              (property) => property.type === AST_NODE_TYPES.SpreadElement,
            )
          )
            report(argument, 'spreadLiteral', '`Object.assign()`');
        }
      },
    };
  },
});
