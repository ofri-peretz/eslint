/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-computed-property-existence-check
 * `if (cache[key])` and `key in cache` with a runtime key also answer for the
 * prototype: `cache['constructor']` exists on every object literal.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  isBooleanType,
  isNumberType,
  isTypeSyntaxWrapper,
  objectKeyName,
  propertyName,
  staticString,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import { typeSymbolNames } from '../../lib/receiver-types';
import {
  isGlobalName,
  isGlobalNamed,
  message,
  followDeclaredConst,
} from '../../lib/static-values';

type MessageIds = 'dynamicExistence';
type RuleOptions = [];

// @vocabulary receivers whose own properties are not what a key lookup reads
const NOT_PLAIN_OBJECTS: ReadonlySet<string> = new Set([
  'Array',
  'ReadonlyArray',
  'String',
  'Map',
  'ReadonlyMap',
  'Set',
  'ReadonlySet',
  'WeakMap',
  'WeakSet',
]);

export const noComputedPropertyExistenceCheck = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-computed-property-existence-check',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-computed-property-existence-check.md',
      description:
        'Disallow existence checks with a runtime property key that the prototype also answers',
    },
    messages: {
      dynamicExistence: message(
        'no-computed-property-existence-check',
        'Prototype-blind existence check',
        'A runtime key also matches inherited names such as `constructor`',
        'Use `Object.hasOwn(object, key)`',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `Map<K, V> | ReadonlySet<T> | string` in a JSDoc type. */
    function jsdocNamesOther(fn: TSESTree.Node, tag: RegExp): boolean {
      const comment = context.sourceCode.getCommentsBefore(fn).at(-1);
      const written = comment && tag.exec(comment.value)?.[1];
      return !!written?.split('|').every((part) => {
        const name = part.split('<')[0].trim();
        return name === 'string' || NOT_PLAIN_OBJECTS.has(name);
      });
    }

    function annotationNamesOther(type: TSESTree.TypeNode): boolean {
      if (type.type === AST_NODE_TYPES.TSUnionType)
        return type.types.every(annotationNamesOther);
      return (
        type.type === AST_NODE_TYPES.TSStringKeyword ||
        type.type === AST_NODE_TYPES.TSArrayType ||
        (type.type === AST_NODE_TYPES.TSTypeReference &&
          type.typeName.type === AST_NODE_TYPES.Identifier &&
          NOT_PLAIN_OBJECTS.has(type.typeName.name))
      );
    }

    /**
     * What a parameter or a local function's result is declared as, without type
     * information: the annotation when there is one, else its JSDoc.
     */
    function isDeclaredOther(node: TSESTree.Node): boolean {
      const call = node.type === AST_NODE_TYPES.CallExpression;
      const name = call ? node.callee : node;
      if (name.type !== AST_NODE_TYPES.Identifier) return false;
      const def = variableOf(name, context.sourceCode)?.defs[0];
      if (call) {
        if (def?.type !== 'FunctionName') return false;
        const declared = def.node.returnType?.typeAnnotation;
        return declared
          ? annotationNamesOther(declared)
          : jsdocNamesOther(def.node, /@returns?\s*\{([^{}]*)\}/);
      }
      const declared = (def?.name as TSESTree.Identifier | undefined)
        ?.typeAnnotation?.typeAnnotation;
      if (declared) return annotationNamesOther(declared);
      return (
        def?.type === 'Parameter' &&
        jsdocNamesOther(
          def.node,
          new RegExp(
            `@param\\s*\\{([^{}]*)\\}\\s*${(node as TSESTree.Identifier).name}(?![\\w$])`,
          ),
        )
      );
    }

    /** Arrays, strings, collections and prototype-less objects. */
    function isOtherReceiver(node: TSESTree.Node): boolean {
      if (
        typeSymbolNames(context, node)?.every((n) => NOT_PLAIN_OBJECTS.has(n))
      )
        return true;
      const made = followDeclaredConst(
        unwrapTypeSyntax(node),
        context.sourceCode,
      );
      if (isDeclaredOther(made)) return true;
      switch (made.type) {
        case AST_NODE_TYPES.ArrayExpression:
        case AST_NODE_TYPES.TemplateLiteral:
          return true;
        case AST_NODE_TYPES.Literal:
          return typeof made.value === 'string';
        case AST_NODE_TYPES.NewExpression:
          return (
            made.callee.type === AST_NODE_TYPES.Identifier &&
            NOT_PLAIN_OBJECTS.has(made.callee.name)
          );
        case AST_NODE_TYPES.CallExpression:
          return (
            made.callee.type === AST_NODE_TYPES.MemberExpression &&
            propertyName(made.callee) === 'create' &&
            made.arguments[0]?.type === AST_NODE_TYPES.Literal &&
            made.arguments[0].value === null
          );
        case AST_NODE_TYPES.ObjectExpression:
          return made.properties.some(
            (p) =>
              p.type === AST_NODE_TYPES.Property &&
              !p.computed &&
              objectKeyName(p) === '__proto__' &&
              p.value.type === AST_NODE_TYPES.Literal &&
              p.value.value === null,
          );
        default:
          return false;
      }
    }

    /** `window`, `process`: a configured global, not merely an undeclared name. */
    function isBuiltinGlobal(node: TSESTree.Node): boolean {
      if (node.type !== AST_NODE_TYPES.Identifier) return false;
      return variableOf(node, context.sourceCode)?.defs.length === 0;
    }

    /** Written in the source, or a number: never a prototype member name. */
    function isFixedKey(node: TSESTree.Node): boolean {
      const key = unwrapTypeSyntax(node);
      if (
        key.type === AST_NODE_TYPES.Literal ||
        key.type === AST_NODE_TYPES.PrivateIdentifier ||
        key.type === AST_NODE_TYPES.UpdateExpression ||
        key.type === AST_NODE_TYPES.UnaryExpression ||
        staticString(key) !== null
      )
        return true;
      if (key.type === AST_NODE_TYPES.BinaryExpression)
        return key.operator !== '+';
      if (
        hasParserServices(context) &&
        isNumberType(getTypeOfNode(key, getParserServices(context)))
      )
        return true;
      if (key.type !== AST_NODE_TYPES.Identifier) return false;
      // a loop counter: every write is arithmetic or a numeric literal
      const variable = variableOf(key, context.sourceCode);
      return (
        !!variable?.references.some(
          (r) => r.identifier.parent!.type === AST_NODE_TYPES.UpdateExpression,
        ) &&
        variable.references.every(
          (r) =>
            !r.writeExpr ||
            (r.writeExpr.type === AST_NODE_TYPES.Literal &&
              typeof r.writeExpr.value === 'number'),
        )
      );
    }

    /** `Boolean(…)` of the global, not a local of the same name. */
    function isBooleanCall(
      call: TSESTree.CallExpression,
      argument: TSESTree.Node,
    ): boolean {
      return (
        call.callee.type === AST_NODE_TYPES.Identifier &&
        call.callee.name === 'Boolean' &&
        isGlobalName(call.callee, context.sourceCode) &&
        call.arguments[0] === argument
      );
    }

    /** Is the value only tested for truth? */
    function isTest(node: TSESTree.Node): boolean {
      // `a || b || c`: walk out of the chain instead of recursing on it
      let inner = node;
      while (
        inner.parent!.type === AST_NODE_TYPES.LogicalExpression ||
        inner.parent!.type === AST_NODE_TYPES.ChainExpression ||
        isTypeSyntaxWrapper(inner.parent)
      ) {
        const outer = inner.parent!;
        if (
          outer.type === AST_NODE_TYPES.LogicalExpression &&
          outer.left === inner &&
          outer.parent.type === AST_NODE_TYPES.ExpressionStatement
        )
          return true;
        inner = outer;
      }
      const parent = inner.parent!;
      switch (parent.type) {
        case AST_NODE_TYPES.IfStatement:
        case AST_NODE_TYPES.WhileStatement:
        case AST_NODE_TYPES.DoWhileStatement:
        case AST_NODE_TYPES.ForStatement:
        case AST_NODE_TYPES.ConditionalExpression:
          return parent.test === inner;
        case AST_NODE_TYPES.UnaryExpression:
          return parent.operator === '!';
        case AST_NODE_TYPES.CallExpression:
          return isBooleanCall(parent, inner);
        default:
          return false;
      }
    }

    /** Do two expressions read the same thing, with nothing run in between? */
    function sameReference(a: TSESTree.Node, b: TSESTree.Node): boolean {
      const pairs: [TSESTree.Node, TSESTree.Node][] = [[a, b]];
      for (let pair = pairs.pop(); pair; pair = pairs.pop()) {
        const left = unwrapTypeSyntax(pair[0]);
        const right = unwrapTypeSyntax(pair[1]);
        if (left.type !== right.type) return false;
        switch (left.type) {
          case AST_NODE_TYPES.ThisExpression:
          case AST_NODE_TYPES.Super:
            break;
          case AST_NODE_TYPES.Identifier:
          case AST_NODE_TYPES.PrivateIdentifier:
            if (left.name !== (right as TSESTree.Identifier).name) return false;
            break;
          case AST_NODE_TYPES.Literal:
            // every regex literal is a new object
            if (
              'regex' in left ||
              left.value !== (right as TSESTree.Literal).value
            )
              return false;
            break;
          case AST_NODE_TYPES.MemberExpression: {
            const other = right as TSESTree.MemberExpression;
            const name = propertyName(left);
            if (name !== propertyName(other)) return false;
            if (name === null) pairs.push([left.property, other.property]);
            pairs.push([left.object, other.object]);
            break;
          }
          case AST_NODE_TYPES.BinaryExpression: {
            const other = right as TSESTree.BinaryExpression;
            if (left.operator !== other.operator) return false;
            pairs.push([left.left, other.left], [left.right, other.right]);
            break;
          }
          default:
            return false;
        }
      }
      return true;
    }

    /** `o[k] = !o[k]` is a toggle: an odd number of negations of itself. */
    function isToggle(node: TSESTree.MemberExpression): boolean {
      // `super[k]` reads the parent's property and writes the instance's
      if (node.object.type === AST_NODE_TYPES.Super) return false;
      let current: TSESTree.Node = node;
      let negations = 0;
      for (;;) {
        const parent: TSESTree.Node = current.parent!;
        if (
          parent.type === AST_NODE_TYPES.UnaryExpression &&
          parent.operator === '!'
        )
          negations++;
        else if (
          !isTypeSyntaxWrapper(parent) &&
          !(
            parent.type === AST_NODE_TYPES.CallExpression &&
            !parent.optional &&
            isBooleanCall(parent, current)
          )
        )
          return (
            negations % 2 === 1 &&
            parent.type === AST_NODE_TYPES.AssignmentExpression &&
            parent.operator === '=' &&
            parent.right === current &&
            sameReference(parent.left, node)
          );
        current = parent;
      }
    }

    /** `Object.hasOwn(o, k)` or `Object.keys(o)` of the global `Object`. */
    function objectCall(
      node: TSESTree.Node,
      method: string,
    ): TSESTree.CallExpressionArgument[] | undefined {
      return node.type === AST_NODE_TYPES.CallExpression &&
        node.callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(node.callee) === method &&
        isGlobalNamed(node.callee.object, 'Object', context.sourceCode)
        ? node.arguments
        : undefined;
    }

    /** The key is already proven to be an own property: `hasOwn` or `keys`. */
    function isOwnKey(node: TSESTree.MemberExpression): boolean {
      let child: TSESTree.Node = node;
      for (let up = node.parent; up; child = up, up = up.parent!) {
        if (
          (up.type === AST_NODE_TYPES.LogicalExpression &&
            up.operator === '&&' &&
            up.right === child) ||
          (up.type === AST_NODE_TYPES.IfStatement && up.consequent === child)
        ) {
          const guard =
            up.type === AST_NODE_TYPES.IfStatement ? up.test : up.left;
          const args = objectCall(guard, 'hasOwn');
          if (
            args?.length === 2 &&
            sameReference(args[0], node.object) &&
            sameReference(args[1], node.property)
          )
            return true;
        }
        if (
          up.type === AST_NODE_TYPES.ForOfStatement &&
          up.left.type === AST_NODE_TYPES.VariableDeclaration &&
          up.left.kind === 'const' &&
          sameReference(up.left.declarations[0].id, node.property)
        ) {
          const args = objectCall(up.right, 'keys');
          if (args && sameReference(args[0], node.object)) return true;
        }
      }
      return false;
    }

    return {
      MemberExpression(node: TSESTree.MemberExpression) {
        if (
          !node.computed ||
          isFixedKey(node.property) ||
          !isTest(node) ||
          isToggle(node) ||
          isOwnKey(node) ||
          isOtherReceiver(node.object) ||
          (hasParserServices(context) &&
            isBooleanType(getTypeOfNode(node, getParserServices(context))))
        )
          return;
        context.report({ node, messageId: 'dynamicExistence' });
      },
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (node.operator !== 'in') return;
        const target = unwrapTypeSyntax(node.right);
        // feature detection asks about the prototype chain on purpose
        if (
          isFixedKey(node.left) ||
          isOtherReceiver(target) ||
          isBuiltinGlobal(target) ||
          (target.type === AST_NODE_TYPES.MemberExpression &&
            propertyName(target) === 'prototype')
        )
          return;
        context.report({ node, messageId: 'dynamicExistence' });
      },
    };
  },
});
