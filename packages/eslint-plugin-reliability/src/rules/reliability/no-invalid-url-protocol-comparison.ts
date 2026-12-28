/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  staticString,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import {
  annotatedTypes,
  annotationOf,
  followDeclaredConst,
  isGlobalNamed,
  isImportedUrl,
  memberName,
  message,
} from '../../lib/static-values';
import { platformTypeNames } from '../../lib/receiver-types';

type MessageIds = 'protocol';
const NAME = 'no-invalid-url-protocol-comparison';
const EQUALITY = new Set(['==', '===', '!=', '!==']);
const SEARCHES = new Set(['includes', 'indexOf', 'lastIndexOf']);

export const noInvalidUrlProtocolComparison = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    fixable: 'code',
    docs: {
      description:
        'Disallow comparing `URL#protocol` with a string it can never equal',
    },
    messages: {
      protocol: message(
        NAME,
        'Impossible protocol',
        '`protocol` is lowercase and ends with `:`',
        'Compare with `{{protocol}}`',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** Declared as possibly absent: `url?.protocol` then compares `undefined` too. */
    function isNullable(node: TSESTree.Node): boolean {
      const annotation = annotationOf(node, context.sourceCode);
      return (
        annotation?.type === AST_NODE_TYPES.TSUnionType &&
        annotation.types.some(
          (t) =>
            t.type === AST_NODE_TYPES.TSUndefinedKeyword ||
            t.type === AST_NODE_TYPES.TSNullKeyword,
        )
      );
    }

    function isUrlAnnotation(annotation: TSESTree.TypeNode): boolean {
      return (
        annotatedTypes(annotation, context.sourceCode)?.every(
          (name) => name === 'URL',
        ) ?? false
      );
    }

    /** One value that is a `URL`, not a choice between several. */
    function isUrlValue(node: TSESTree.Node): boolean {
      const sc = context.sourceCode;
      if (
        node.type === AST_NODE_TYPES.TSAsExpression &&
        isUrlAnnotation(node.typeAnnotation)
      )
        return true;
      if (isGlobalNamed(node, 'location', sc)) return true;
      const n = followDeclaredConst(unwrapTypeSyntax(node), sc);
      if (n.type === AST_NODE_TYPES.NewExpression)
        return (
          isGlobalNamed(n.callee, 'URL', sc) || isImportedUrl(n.callee, sc)
        );
      if (
        n.type === AST_NODE_TYPES.MemberExpression &&
        memberName(n, sc) === 'location'
      )
        return (
          isGlobalNamed(n.object, 'window', sc) ||
          isGlobalNamed(n.object, 'document', sc)
        );
      // The checker's type is narrowed by the flow; the annotation is for code without types.
      const names = platformTypeNames(context, node);
      if (names) return names.every((name) => name === 'URL');
      const annotation = annotationOf(n, sc);
      return !!annotation && isUrlAnnotation(annotation);
    }

    /** Every branch the expression can take is a `URL`. */
    function isUrl(node: TSESTree.Node): boolean {
      const todo = [node];
      while (todo.length > 0) {
        const n = todo.pop()!;
        if (n.type === AST_NODE_TYPES.ConditionalExpression)
          todo.push(n.consequent, n.alternate);
        else if (n.type === AST_NODE_TYPES.SequenceExpression)
          todo.push(n.expressions.at(-1)!);
        else if (!isUrlValue(n)) return false;
      }
      return true;
    }

    function isProtocol(node: TSESTree.Node): boolean {
      let n = unwrapTypeSyntax(node);
      if (n.type === AST_NODE_TYPES.ChainExpression) n = n.expression;
      return (
        n.type === AST_NODE_TYPES.MemberExpression &&
        !(n.optional && isNullable(n.object)) &&
        memberName(n, context.sourceCode) === 'protocol' &&
        isUrl(n.object)
      );
    }

    function check(node: TSESTree.Node): void {
      const literal = unwrapTypeSyntax(node);
      const value = staticString(literal);
      if (value === null || !/^[a-z][\d+\-.a-z]*:?$/i.test(value)) return;
      const protocol = `${value.replace(/:$/, '')}:`.toLowerCase();
      if (protocol === value) return;
      context.report({
        node: literal,
        messageId: 'protocol',
        data: { protocol },
        fix: (fixer) => fixer.replaceText(literal, `'${protocol}'`),
      });
    }

    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (!EQUALITY.has(node.operator)) return;
        if (isProtocol(node.left)) check(node.right);
        else if (isProtocol(node.right)) check(node.left);
      },
      SwitchStatement(node: TSESTree.SwitchStatement) {
        if (!isProtocol(node.discriminant)) return;
        for (const { test } of node.cases) if (test) check(test);
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        const [first] = node.arguments;
        if (callee.type !== AST_NODE_TYPES.MemberExpression || !first) return;
        const method = memberName(callee, context.sourceCode) ?? '';
        // Extra arguments mean this is not the built-in search.
        if (node.arguments.length > (method === 'has' ? 1 : 2)) return;
        let list: TSESTree.Node | undefined = unwrapTypeSyntax(callee.object);
        if (method === 'has')
          list =
            list.type === AST_NODE_TYPES.NewExpression &&
            list.arguments.length === 1 &&
            isGlobalNamed(list.callee, 'Set', context.sourceCode)
              ? list.arguments[0]
              : undefined;
        else if (!SEARCHES.has(method)) return;
        if (list?.type !== AST_NODE_TYPES.ArrayExpression || !isProtocol(first))
          return;
        for (const element of list.elements) if (element) check(element);
      },
    };
  },
});
