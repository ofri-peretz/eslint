/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  propertyName,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  getParserServices,
  hasParserServices,
  isAnyType,
  isUnknownType,
} from '@interlace/eslint-devkit';
import { methodCall } from '../utils/array-calls';

type MessageIds = 'preferDirect';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-direct-iteration.md';
const TYPED = [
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
const DEFAULT = new Map<string, readonly string[]>([
  ['Array', ['values']],
  ['ReadonlyArray', ['values']],
  ['Map', ['entries']],
  ['ReadonlyMap', ['entries']],
  ['Set', ['values', 'keys']],
  ['ReadonlySet', ['values', 'keys']],
  ['FormData', ['entries']],
  ['URLSearchParams', ['entries']],
  ...TYPED.map((name): [string, string[]] => [name, ['values']]),
]);
const CONSTRUCTED = new Set([
  'Array',
  'Map',
  'Set',
  'FormData',
  'URLSearchParams',
  ...TYPED,
]);
const COPYING = new Set(['Map', 'WeakMap', 'Set', 'WeakSet', ...TYPED]);

export const preferDirectIteration = createRule<RuleOptions, MessageIds>({
  name: 'prefer-direct-iteration',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer iterating a collection directly over calling the method that is already its default iterator.',
    },
    messages: {
      preferDirect: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Iterator method that is already the default',
        description:
          '`for (const x of set.values())` iterates what `for (const x of set)` already iterates',
        severity: 'LOW',
        fix: 'Iterate the collection directly',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    type Node = TSESTree.Node;

    const isBuiltin = (name: string, at: Node): boolean => {
      let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(at);
      while (scope) {
        if (scope.set.get(name)?.defs.length) return false;
        scope = scope.upper;
      }
      return true;
    };

    /** The built-in kinds a type annotation names; null when any part is something else. */
    const annotated = (type: TSESTree.TypeNode): string[] | null => {
      if (type.type === 'TSArrayType' || type.type === 'TSTupleType')
        return ['Array'];
      if (type.type === 'TSTypeOperator')
        return type.operator === 'readonly'
          ? annotated(type.typeAnnotation!)
          : null;
      if (type.type === 'TSUnionType') {
        const parts = type.types.map(annotated);
        return parts.every((p) => p !== null) ? parts.flatMap((p) => p!) : null;
      }
      if (
        type.type !== 'TSTypeReference' ||
        type.typeName.type !== 'Identifier'
      )
        return null;
      const { name } = type.typeName;
      return DEFAULT.has(name) && isBuiltin(name, type) ? [name] : null;
    };

    const written = (node: Node, depth: number): string[] | null => {
      if (depth > 5) return null;
      switch (node.type) {
        case 'ArrayExpression':
          return ['Array'];
        case 'TSAsExpression':
        case 'TSSatisfiesExpression':
        case 'TSTypeAssertion':
          return (
            annotated(node.typeAnnotation) ??
            written(node.expression, depth + 1)
          );
        case 'TSNonNullExpression':
          return written(node.expression, depth + 1);
        case 'NewExpression':
        case 'CallExpression': {
          const callee = node.callee;
          if (callee.type === 'Identifier') {
            const allowed =
              node.type === 'NewExpression'
                ? CONSTRUCTED.has(callee.name)
                : callee.name === 'Array';
            return allowed && isBuiltin(callee.name, callee)
              ? [callee.name]
              : null;
          }
          return node.type === 'CallExpression' &&
            callee.type === 'MemberExpression' &&
            callee.object.type === 'Identifier' &&
            (callee.object.name === 'Array' ||
              TYPED.includes(callee.object.name)) &&
            // @vocabulary ECMAScript Array.from / TypedArray.of
            ['from', 'of'].includes(propertyName(callee) ?? '') &&
            isBuiltin(callee.object.name, callee)
            ? [callee.object.name]
            : null;
        }
        case 'Identifier': {
          let scope: TSESLint.Scope.Scope | null =
            context.sourceCode.getScope(node);
          while (scope) {
            const variable = scope.set.get(node.name);
            if (variable) {
              const [def] = variable.defs;
              if (
                variable.defs.length !== 1 ||
                (def.type !== 'Variable' && def.type !== 'Parameter')
              )
                return null;
              const id = def.name as TSESTree.Identifier;
              if (id.typeAnnotation)
                return annotated(id.typeAnnotation.typeAnnotation);
              return def.type === 'Variable' &&
                def.node.id === id &&
                def.node.init &&
                def.parent?.type === 'VariableDeclaration' &&
                def.parent.kind === 'const'
                ? written(def.node.init, depth + 1)
                : null;
            }
            scope = scope.upper;
          }
          return null;
        }
        default:
          return null;
      }
    };

    const kindsOf = (node: Node): string[] | null => {
      if (!hasParserServices(context)) return written(node, 0);
      const services = getParserServices(context);
      const program = services.program!;
      const checker = program.getTypeChecker();
      const type = checker.getTypeAtLocation(
        services.esTreeNodeToTSNodeMap.get(node),
      );
      if (isAnyType(type) || isUnknownType(type)) return null;
      const kinds: string[] = [];
      for (const part of type.isUnion() ? type.types : [type]) {
        if (checker.isArrayType(part) || checker.isTupleType(part)) {
          kinds.push('Array');
          continue;
        }
        const symbol = part.getSymbol();
        const builtin = symbol?.declarations?.some((d) =>
          program.isSourceFileDefaultLibrary(d.getSourceFile()),
        );
        if (!symbol || !builtin) return null;
        kinds.push(symbol.getName());
      }
      return kinds;
    };

    const check = (expr: Node) => {
      const m = methodCall(expr, ['values', 'keys', 'entries']);
      if (!m || m.args.length > 0) return;
      const kinds = kindsOf(m.object);
      if (
        !kinds ||
        kinds.length === 0 ||
        !kinds.every((k) => DEFAULT.get(k)?.includes(m.name))
      )
        return;
      const dot = context.sourceCode.getTokenBefore(m.member.property)!;
      // `(a.values)()` cannot be cut at the dot
      const end = m.member.computed
        ? context.sourceCode.getTokenAfter(m.member.property)!
        : m.member.property;
      const plain = context.sourceCode.getTokenAfter(end)?.value === '(';
      context.report({
        node: m.member.property,
        messageId: 'preferDirect',
        fix:
          !plain || context.sourceCode.getCommentsInside(m.call).length > 0
            ? null
            : (fixer) => fixer.removeRange([dot.range[0], m.call.range[1]]),
      });
    };

    /** The argument a built-in iterates, if `node` is such a consumer. */
    const consumed = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): Node | null => {
      const callee = node.callee;
      const [first] = node.arguments;
      if (!first) return null;
      if (node.type === 'NewExpression')
        return callee.type === 'Identifier' &&
          node.arguments.length === 1 &&
          COPYING.has(callee.name) &&
          isBuiltin(callee.name, callee)
          ? first
          : null;
      if (
        callee.type !== 'MemberExpression' ||
        callee.object.type !== 'Identifier' ||
        !isBuiltin(callee.object.name, callee)
      )
        return null;
      const owner = callee.object.name;
      const name = propertyName(callee) ?? '';
      if (name === 'from' && (owner === 'Array' || TYPED.includes(owner)))
        return first;
      if (node.arguments.length !== 1) return null;
      if (owner === 'Object' && name === 'fromEntries') return first;
      return owner === 'Promise' &&
        ['all', 'allSettled', 'any', 'race'].includes(name)
        ? first
        : null;
    };

    const consume = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ) => {
      const argument = consumed(node);
      if (argument) check(argument);
    };

    return {
      ForOfStatement: (node: TSESTree.ForOfStatement) => check(node.right),
      YieldExpression(node: TSESTree.YieldExpression) {
        if (node.delegate && node.argument) check(node.argument);
      },
      SpreadElement(node: TSESTree.SpreadElement) {
        if (node.parent.type !== 'ObjectExpression') check(node.argument);
      },
      CallExpression: consume,
      NewExpression: consume,
    };
  },
});
