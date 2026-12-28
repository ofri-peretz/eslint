/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  propertyName,
  createRule,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import {
  constantOf,
  followDeclaredConst,
  isGlobalName,
  isGlobalNamed,
  memberName,
  message,
} from '../../lib/static-values';
import { platformTypeNames } from '../../lib/receiver-types';

type MessageIds = 'empty' | 'whitespace';
const NAME = 'no-invalid-dom-token';
// @vocabulary DOM properties that are a DOMTokenList
const TOKEN_LISTS = new Set([
  'classList',
  'relList',
  'sandbox',
  'part',
  'sizes',
  'blocking',
  'htmlFor',
  'controlsList',
]);
// @vocabulary DOMTokenList methods and how many leading arguments are tokens
const TOKEN_ARGUMENTS = new Map([
  ['add', Infinity],
  ['remove', Infinity],
  ['toggle', 1],
  ['replace', 2],
]);
// DOM tokens reject exactly Infra's ASCII whitespace.
const ASCII_WHITESPACE = /[\t\n\f\r ]/;

export const noInvalidDomToken = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      description: 'Disallow empty DOM tokens and tokens containing whitespace',
    },
    messages: {
      empty: message(
        NAME,
        'Empty DOM token',
        'An empty token throws `SyntaxError`',
        'Remove the empty token',
      ),
      whitespace: message(
        NAME,
        'DOM token with whitespace',
        'A token with whitespace throws `InvalidCharacterError`',
        'Pass each token as its own argument',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** Receivers that certainly have no token list of the platform's. */
    function isValueLiteral(node: TSESTree.Node): boolean {
      const n = unwrapTypeSyntax(followDeclaredConst(node, context.sourceCode));
      // spelling: expressions that build a plain value
      return (
        /^(Literal|TemplateLiteral|ObjectExpression|ArrayExpression|ClassExpression|FunctionExpression|ArrowFunctionExpression)$/.test(
          n.type,
        ) ||
        (n.type === AST_NODE_TYPES.Identifier &&
          n.name === 'undefined' &&
          isGlobalName(n, context.sourceCode))
      );
    }

    function strip(node: TSESTree.Node): TSESTree.Node {
      const n = unwrapTypeSyntax(node);
      return n.type === AST_NODE_TYPES.ChainExpression
        ? unwrapTypeSyntax(n.expression)
        : n;
    }

    function isTokenList(receiver: TSESTree.Node): boolean {
      const r = strip(receiver);
      if (
        r.type === AST_NODE_TYPES.MemberExpression &&
        TOKEN_LISTS.has(memberName(r, context.sourceCode) ?? '') &&
        !isValueLiteral(r.object)
      )
        return true;
      // The asserted type first, then what it was asserted from.
      return [receiver, r].some((n) =>
        platformTypeNames(context, n)?.every((name) => name === 'DOMTokenList'),
      );
    }

    /** The token's parts in order; `undefined` for one only known at run time. */
    function partsOf(token: TSESTree.Node): (string | undefined)[] {
      const todo: (TSESTree.Node | string)[] = [token];
      const parts: (string | undefined)[] = [];
      for (let budget = 100; todo.length > 0 && budget > 0; budget--) {
        const next = todo.pop()!;
        if (typeof next === 'string') {
          parts.push(next);
          continue;
        }
        const known = constantOf(next, context.sourceCode);
        const n = unwrapTypeSyntax(
          followDeclaredConst(next, context.sourceCode),
        );
        if (known)
          parts.push(typeof known.value === 'string' ? known.value : undefined);
        else if (
          n.type === AST_NODE_TYPES.BinaryExpression &&
          n.operator === '+'
        )
          todo.push(n.right, n.left);
        else if (n.type === AST_NODE_TYPES.TemplateLiteral)
          for (let i = n.quasis.length - 1; i >= 0; i--) {
            if (i < n.expressions.length) todo.push(n.expressions[i]!);
            todo.push(n.quasis[i]!.value.cooked!);
          }
        else if (
          n.type === AST_NODE_TYPES.CallExpression &&
          n.arguments[0] &&
          n.callee.type === AST_NODE_TYPES.MemberExpression &&
          memberName(n.callee, context.sourceCode) === 'freeze' &&
          isGlobalNamed(n.callee.object, 'Object', context.sourceCode)
        )
          todo.push(n.arguments[0]);
        else parts.push(undefined);
      }
      return parts;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = strip(node.callee);
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const count = TOKEN_ARGUMENTS.get(propertyName(callee) ?? '');
        if (count === undefined || !isTokenList(callee.object)) return;
        for (const argument of node.arguments.slice(0, count)) {
          if (argument.type === AST_NODE_TYPES.SpreadElement) {
            if (count !== Infinity) break;
            continue;
          }
          const parts = partsOf(argument);
          if (parts.every((part) => part === ''))
            context.report({ node: argument, messageId: 'empty' });
          else if (
            parts.some(
              (part) => part !== undefined && ASCII_WHITESPACE.test(part),
            )
          )
            context.report({ node: argument, messageId: 'whitespace' });
        }
      },
    };
  },
});
