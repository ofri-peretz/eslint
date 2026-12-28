/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import {
  constantOf,
  isGlobalNamed,
  memberName,
  message,
  readResolvedObject,
} from '../../lib/static-values';

/** `Symbol` members that are not well-known symbols. */
const NOT_WELL_KNOWN = new Set(['for', 'keyFor', 'prototype']);

type MessageIds = 'incompatible' | 'nonObject' | 'nonCallable' | 'unknownField';
const NAME = 'no-invalid-property-descriptor';
// @vocabulary which argument of which `Object`/`Reflect` method is a descriptor or a map of them
const DESCRIPTOR_ARGUMENT = new Map([
  ['defineProperty', 2],
  ['defineProperties', 1],
  ['create', 1],
]);
// @vocabulary ECMAScript property descriptor fields
const FIELDS = new Set([
  'value',
  'writable',
  'get',
  'set',
  'enumerable',
  'configurable',
]);

export const noInvalidPropertyDescriptor = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      description:
        'Disallow property descriptors that throw or are silently ignored',
    },
    messages: {
      incompatible: message(
        NAME,
        'Mixed descriptor',
        '`get`/`set` cannot be combined with `value`/`writable`',
        'Keep one kind of descriptor',
      ),
      nonObject: message(
        NAME,
        'Descriptor is not an object',
        'A descriptor must be an object',
        'Pass `{ value }` or `{ get }`',
      ),
      nonCallable: message(
        NAME,
        'Accessor is not a function',
        '`{{name}}` must be a function or `undefined`',
        'Pass a function',
      ),
      unknownField: message(
        NAME,
        'Unknown descriptor field',
        '`{{name}}` is ignored',
        'Use value, writable, get, set, enumerable or configurable',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    // spelling: type syntax with no run-time effect
    const TYPE_WRAPPER =
      /^TS(As|NonNull|Satisfies)Expression$|^TSTypeAssertion$/;
    function bare(node: TSESTree.Node): TSESTree.Node {
      let n = node;
      while (TYPE_WRAPPER.test(n.type))
        n = (n as TSESTree.TSNonNullExpression).expression;
      return n;
    }

    /** The nearest ancestor that is not a type assertion, and the child it holds. */
    function holderOf(node: TSESTree.Node): [TSESTree.Node, TSESTree.Node] {
      let child = node;
      while (TYPE_WRAPPER.test(child.parent!.type)) child = child.parent!;
      return [child, child.parent!];
    }

    function isDescriptorArgument(node: TSESTree.Node): boolean {
      const [child, parent] = holderOf(node);
      return (
        parent.type === AST_NODE_TYPES.CallExpression &&
        parent.callee.type === AST_NODE_TYPES.MemberExpression &&
        DESCRIPTOR_ARGUMENT.get(
          memberName(parent.callee, context.sourceCode) ?? '',
        ) === parent.arguments.indexOf(child as TSESTree.Expression)
      );
    }

    /** Is the value passed only where it is read, never where it can be changed? */
    function isOnlyDescribing(node: TSESTree.Node): boolean {
      if (isDescriptorArgument(node)) return true;
      // `const map = { key: descriptor }; Object.create(proto, map)`
      const [, property] = holderOf(node);
      if (property.type !== AST_NODE_TYPES.Property) return false;
      const [map, holder] = holderOf(property.parent);
      if (holder.type !== AST_NODE_TYPES.VariableDeclarator)
        return isDescriptorArgument(map);
      return context.sourceCode.getDeclaredVariables(holder).every((v) => {
        const reads = v.references.filter((r) => !r.isWrite());
        return (
          reads.length > 0 &&
          reads.every((r) =>
            isDescriptorArgument(r.identifier as TSESTree.Node),
          )
        );
      });
    }

    /** The object literal a `const` holds, when nothing can have changed it. */
    function literalOf(node: TSESTree.Node): TSESTree.Node {
      const n = bare(node);
      if (n.type !== AST_NODE_TYPES.Identifier) return n;
      const variable = variableOf(n, context.sourceCode);
      const def = variable?.defs[0];
      if (
        def?.type !== 'Variable' ||
        def.parent.kind !== 'const' ||
        def.node.id !== def.name ||
        !def.node.init
      )
        return n;
      if (
        def.node.range[1] > n.range[0] ||
        def.parent.parent?.type === AST_NODE_TYPES.ExportNamedDeclaration
      )
        return n;
      const value = bare(def.node.init);
      // An alias of another binding is left alone.
      if (value.type === AST_NODE_TYPES.Identifier) return n;
      const untouched = variable!.references.every(
        (r) => r.isWrite() || isOnlyDescribing(r.identifier as TSESTree.Node),
      );
      return untouched ? value : n;
    }

    /** Certainly not an object, function or `undefined`. */
    function isPrimitive(node: TSESTree.Node): boolean {
      const known = constantOf(node, context.sourceCode);
      if (known) return true;
      const n = unwrapTypeSyntax(node);
      if (n.type === AST_NODE_TYPES.MemberExpression)
        return (
          isGlobalNamed(n.object, 'Symbol', context.sourceCode) &&
          !NOT_WELL_KNOWN.has(propertyName(n) ?? '')
        );
      return (
        n.type === AST_NODE_TYPES.TemplateLiteral ||
        n.type === AST_NODE_TYPES.BinaryExpression ||
        n.type === AST_NODE_TYPES.UpdateExpression ||
        n.type === AST_NODE_TYPES.UnaryExpression
      );
    }

    function check(node: TSESTree.Node, seen: Set<TSESTree.Node>): void {
      const literal = literalOf(node);
      // A descriptor shared by several calls is reported once.
      if (seen.has(literal)) return;
      seen.add(literal);
      const object = readResolvedObject(literal, context.sourceCode);
      if (!object) {
        if (isPrimitive(literal))
          context.report({ node, messageId: 'nonObject' });
        return;
      }
      // A spread, prototype or unknown key can change what the rest means.
      if (!object.complete) return;
      const { props } = object;
      if (
        (props.has('get') || props.has('set')) &&
        (props.has('value') || props.has('writable'))
      )
        context.report({ node, messageId: 'incompatible' });
      for (const [name, property] of props) {
        if (!FIELDS.has(name))
          context.report({
            node: property.key,
            messageId: 'unknownField',
            data: { name },
          });
        else if (
          (name === 'get' || name === 'set') &&
          property.kind === 'init'
        ) {
          const value = unwrapTypeSyntax(property.value as TSESTree.Expression);
          const known = constantOf(value, context.sourceCode);
          if (
            value.type === AST_NODE_TYPES.ObjectExpression ||
            value.type === AST_NODE_TYPES.ArrayExpression ||
            (value.type === AST_NODE_TYPES.Literal && 'regex' in value) ||
            (known ? known.value !== undefined : isPrimitive(value))
          )
            context.report({
              node: value,
              messageId: 'nonCallable',
              data: { name },
            });
        }
      }
    }

    const reported = new Set<TSESTree.Node>();
    return {
      Program() {
        reported.clear();
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return;
        const owner = callee.object;
        if (owner.type !== AST_NODE_TYPES.Identifier) return;
        const method = memberName(callee, context.sourceCode) ?? '';
        const onObject = isGlobalNamed(owner, 'Object', context.sourceCode);
        const onReflect =
          method === 'defineProperty' &&
          isGlobalNamed(owner, 'Reflect', context.sourceCode);
        const index = DESCRIPTOR_ARGUMENT.get(method);
        if (index === undefined || (!onObject && !onReflect)) return;
        const argument = node.arguments[index];
        if (
          !argument ||
          node.arguments
            .slice(0, index + 1)
            .some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        if (method === 'defineProperty') check(argument, reported);
        else
          for (const property of readResolvedObject(
            literalOf(argument),
            context.sourceCode,
          )?.props.values() ?? [])
            if (property.kind === 'init' && !property.method)
              check(property.value as TSESTree.Expression, reported);
      },
    };
  },
});
