/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  variableOf,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import {
  annotationOf,
  constantOf,
  isGlobalNamed,
  message,
  readObject,
  followDeclaredConst,
} from '../../lib/static-values';

type MessageIds = 'bodyNotAllowed';
type Call = TSESTree.CallExpression | TSESTree.NewExpression;
const NAME = 'no-invalid-fetch-options';

export const noInvalidFetchOptions = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: { description: 'Disallow a `body` on a `GET` or `HEAD` request' },
    messages: {
      bodyNotAllowed: message(
        NAME,
        'Body on {{method}}',
        '`fetch` throws `TypeError` for a body on a {{method}} request',
        'Remove `body` or use POST/PUT/PATCH',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** The method the options set; `{value: undefined}` if they certainly do not, `undefined` if unknown. */
    function methodOf(
      options: TSESTree.Node | undefined,
    ): { value: unknown } | undefined {
      if (!options) return { value: undefined };
      const object = readObject(options);
      if (!object) return undefined;
      const property = object.props.get('method');
      if (!property) return object.complete ? { value: undefined } : undefined;
      return property.kind === 'init'
        ? constantOf(property.value, context.sourceCode)
        : undefined;
    }

    /** The `body` property, unless it is certainly nullish. */
    function bodyOf(
      options: TSESTree.Node | undefined,
    ): TSESTree.Property | undefined {
      const property = readObject(options)?.props.get('body');
      if (!property) return undefined;
      const known = constantOf(property.value, context.sourceCode);
      return known && known.value == null ? undefined : property;
    }

    /** `new Request(…)` inputs, outermost first, ending at the innermost URL. */
    function chain(input: TSESTree.Node): {
      requests: TSESTree.NewExpression[];
      url: TSESTree.Node;
      opaque: boolean;
    } {
      const requests: TSESTree.NewExpression[] = [];
      let url = input;
      for (;;) {
        const n = followDeclaredConst(
          unwrapTypeSyntax(url),
          context.sourceCode,
        );
        if (
          n.type !== AST_NODE_TYPES.NewExpression ||
          !isGlobalNamed(n.callee, 'Request', context.sourceCode) ||
          !n.arguments[0] ||
          requests.includes(n)
        )
          return { requests, url, opaque: false };
        const [first] = n.arguments;
        // A spread can supply the input and the options.
        if (first.type === AST_NODE_TYPES.SpreadElement)
          return { requests, url, opaque: true };
        requests.push(n);
        url = first;
      }
    }

    /** Is the input certainly a URL rather than a `Request` with its own method? */
    function isUrl(input: TSESTree.Node): boolean {
      let node: TSESTree.Node | null | undefined = input;
      const seen = new Set<TSESTree.Node>();
      while (node && !seen.has(node)) {
        seen.add(node);
        if (
          (node.type === AST_NODE_TYPES.TSAsExpression ||
            node.type === AST_NODE_TYPES.TSSatisfiesExpression) &&
          node.typeAnnotation.type === AST_NODE_TYPES.TSStringKeyword
        )
          return true;
        if (
          annotationOf(node, context.sourceCode)?.type ===
          AST_NODE_TYPES.TSStringKeyword
        )
          return true;
        const def: TSESLint.Scope.Definition | undefined =
          node.type === AST_NODE_TYPES.Identifier
            ? variableOf(node, context.sourceCode)?.defs[0]
            : undefined;
        node =
          def?.type === 'Variable' && def.node.id === def.name
            ? def.node.init
            : null;
      }
      const n = followDeclaredConst(
        unwrapTypeSyntax(input),
        context.sourceCode,
      );
      // Concatenating a string literal makes a string.
      let left: TSESTree.Node = n;
      while (
        left.type === AST_NODE_TYPES.BinaryExpression &&
        left.operator === '+'
      ) {
        if (
          typeof constantOf(left.right, context.sourceCode)?.value === 'string'
        )
          return true;
        left = left.left;
      }
      return (
        typeof constantOf(left, context.sourceCode)?.value === 'string' ||
        n.type === AST_NODE_TYPES.TemplateLiteral ||
        (n.type === AST_NODE_TYPES.NewExpression &&
          isGlobalNamed(n.callee, 'URL', context.sourceCode))
      );
    }

    function check(node: Call): void {
      const [input, options] = node.arguments;
      if (!input || input.type === AST_NODE_TYPES.SpreadElement) return;
      const object = readObject(options);
      let method = methodOf(options);
      if (!object || !method) return;
      const { requests, url, opaque } = chain(input);
      if (method.value === undefined) {
        for (const request of requests) {
          method = methodOf(request.arguments[1]);
          if (!method || method.value !== undefined) break;
        }
        if (!method || (opaque && method.value === undefined)) return;
      }
      let name = method.value;
      if (name === undefined) {
        if (!isUrl(url)) return;
        name = 'GET';
      }
      if (typeof name !== 'string') return;
      const upper = name.toUpperCase();
      if (upper !== 'GET' && upper !== 'HEAD') return;
      const body = bodyOf(options);
      // Omitting `body`, or setting it to null, does not clear a Request's own body.
      if (!body && !requests.some((r) => bodyOf(r.arguments[1]))) return;
      context.report({
        node: body?.key ?? object.props.get('method')?.key ?? options!,
        messageId: 'bodyNotAllowed',
        data: { method: upper },
      });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (isGlobalNamed(node.callee, 'fetch', context.sourceCode))
          check(node);
      },
      NewExpression(node: TSESTree.NewExpression) {
        if (isGlobalNamed(node.callee, 'Request', context.sourceCode))
          check(node);
      },
    };
  },
});
