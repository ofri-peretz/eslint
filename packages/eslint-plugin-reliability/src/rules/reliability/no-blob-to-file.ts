/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-blob-to-file
 * A `File` built from one `Blob`, used once by an API that takes the `Blob`
 * itself (`URL.createObjectURL`, `FormData#append`/`set`).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  staticString,
  variableOf,
} from '@interlace/eslint-devkit';
import {
  isGlobalName,
  isGlobalNamed,
  message,
  followDeclaredConst,
} from '../../lib/static-values';

type MessageIds = 'blobToFile';
type RuleOptions = [];

export const noBlobToFile = createRule<RuleOptions, MessageIds>({
  name: 'no-blob-to-file',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-blob-to-file.md',
      description: 'Disallow wrapping a `Blob` in a `File` that adds nothing',
    },
    messages: {
      blobToFile: message(
        'no-blob-to-file',
        'Blob wrapped in File',
        'The `File` copies a `Blob` the next call accepts as it is',
        'Pass the `Blob`; for `FormData`, give the file name as the third argument',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `new Name(…)` of the unshadowed global, with `min` to `max` plain arguments. */
    function construction(
      node: TSESTree.Node,
      name: string,
      min: number,
      max: number,
    ): node is TSESTree.NewExpression {
      return (
        node.type === AST_NODE_TYPES.NewExpression &&
        node.callee.type === AST_NODE_TYPES.Identifier &&
        node.callee.name === name &&
        isGlobalName(node.callee, context.sourceCode) &&
        node.arguments.length >= min &&
        node.arguments.length <= max &&
        node.arguments.every((a) => a.type !== AST_NODE_TYPES.SpreadElement)
      );
    }

    function takesBlob(use: TSESTree.Identifier): boolean {
      const call = use.parent;
      if (
        call.type !== AST_NODE_TYPES.CallExpression ||
        call.optional ||
        call.callee.type !== AST_NODE_TYPES.MemberExpression ||
        call.callee.optional
      )
        return false;
      const method = propertyName(call.callee);
      const object = call.callee.object;
      if (method === 'createObjectURL')
        return (
          call.arguments.length === 1 &&
          isGlobalNamed(object, 'URL', context.sourceCode)
        );
      return (
        (method === 'append' || method === 'set') &&
        (call.arguments.length === 2 || call.arguments.length === 3) &&
        call.arguments[1] === use &&
        construction(
          followDeclaredConst(object, context.sourceCode),
          'FormData',
          0,
          0,
        )
      );
    }

    return {
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        const declaration = node.parent as TSESTree.VariableDeclaration;
        const init = node.init;
        if (
          node.id.type !== AST_NODE_TYPES.Identifier ||
          declaration.kind !== 'const' ||
          declaration.declarations.length !== 1 ||
          (declaration.parent.type !== AST_NODE_TYPES.Program &&
            declaration.parent.type !== AST_NODE_TYPES.BlockStatement) ||
          !init ||
          !construction(init, 'File', 2, 2)
        )
          return;
        const [bits, fileName] = init.arguments;
        if (
          bits.type !== AST_NODE_TYPES.ArrayExpression ||
          bits.elements.length !== 1 ||
          bits.elements[0]?.type !== AST_NODE_TYPES.Identifier ||
          staticString(fileName) === null
        )
          return;
        const blob = bits.elements[0];
        const made = followDeclaredConst(blob, context.sourceCode);
        if (
          made.range[0] > init.range[0] ||
          !(
            construction(made, 'Blob', 0, 1) || construction(made, 'File', 2, 2)
          )
        )
          return;
        const uses = context.sourceCode
          .getDeclaredVariables(node)[0]
          .references.filter((r) => !r.init);
        if (uses.length !== 1) return;
        const use = uses[0].identifier as TSESTree.Identifier;
        // the blob name must mean the same binding where it would be written
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(use);
        while (scope && !scope.set.has(blob.name)) scope = scope.upper;
        if (
          !takesBlob(use) ||
          scope?.set.get(blob.name) !== variableOf(blob, context.sourceCode)
        )
          return;
        context.report({ node: init, messageId: 'blobToFile' });
      },
    };
  },
});
