/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-readonly-props
 *
 * A function component's props object must not be writable through its type.
 * Decided by the resolved type, so `Readonly<P>`, `readonly` members and mapped
 * types all count. Needs type information; silent without it.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  getParserServices,
  hasParserServices,
  MessageIcons,
  variableOf,
} from '@interlace/eslint-devkit';
import type * as ts from 'typescript';
import { nearestFunction } from '../../utils/render-scope';

type MessageIds = 'mutableProps' | 'wrapReadonly';

/** The compiler's internal `CheckFlags.Readonly`, set on mapped-type members. */
const CHECK_FLAGS_READONLY = 8;

type TransientSymbol = ts.Symbol & {
  links?: { checkFlags?: number };
  checkFlags?: number;
};

export const requireReadonlyProps = createRule<[], MessageIds>({
  name: 'require-readonly-props',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    hasSuggestions: true,
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/require-readonly-props.md',
      description: 'Require function component props to be typed read-only',
    },
    schema: [],
    messages: {
      mutableProps: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Mutable Props Type',
        description: 'The component can assign to its own props',
        severity: 'LOW',
        fix: 'Type the parameter as Readonly<Props> or mark every member readonly',
        documentationLink:
          'https://react.dev/learn/passing-props-to-a-component',
      }),
      wrapReadonly: 'Wrap the props type in Readonly<>',
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    let services: ReturnType<typeof getParserServices>;
    let tsm: typeof ts;
    let rendering: Set<TSESTree.Node>;

    /** The same questions the compiler's `isReadonlySymbol` asks. */
    function isReadonlyMember(symbol: TransientSymbol): boolean {
      const checkFlags = symbol.links?.checkFlags ?? symbol.checkFlags ?? 0;
      if ((checkFlags & CHECK_FLAGS_READONLY) !== 0) return true;
      if ((symbol.flags & tsm.SymbolFlags.EnumMember) !== 0) return true;
      if (
        (symbol.flags & tsm.SymbolFlags.GetAccessor) !== 0 &&
        (symbol.flags & tsm.SymbolFlags.SetAccessor) === 0
      )
        return true;
      // Mapped members have no value declaration, so a `-readonly` mapping is
      // not overruled by the source member it came from.
      const declaration = symbol.valueDeclaration;
      return (
        declaration !== undefined &&
        (tsm.getCombinedModifierFlags(declaration) &
          tsm.ModifierFlags.Readonly) !==
          0
      );
    }

    function returnsJsx(argument: TSESTree.Expression): boolean {
      let value: TSESTree.Node = argument;
      if (argument.type === AST_NODE_TYPES.Identifier) {
        const writes = variableOf(
          argument,
          context.sourceCode,
        )?.references.filter((r) => r.isWrite());
        if (writes?.length === 1 && writes[0].writeExpr)
          value = writes[0].writeExpr;
      }
      return (
        value.type === AST_NODE_TYPES.JSXElement ||
        value.type === AST_NODE_TYPES.JSXFragment
      );
    }

    return {
      before() {
        if (!hasParserServices(context)) return false;
        services = getParserServices(context);
        // Loaded here, not imported: typescript is an optional peer.
        tsm = require('typescript') as typeof ts;
        rendering = new Set();
        return true;
      },
      ReturnStatement(node: TSESTree.ReturnStatement) {
        if (node.argument && returnsJsx(node.argument))
          rendering.add(nearestFunction(node)!);
      },
      'FunctionDeclaration:exit'(node: TSESTree.FunctionDeclaration) {
        if (!node.id || !/^[A-Z]/.test(node.id.name)) return;
        if (node.params.length !== 1 || !rendering.has(node)) return;
        const param = node.params[0] as TSESTree.Identifier;
        const annotation = param.typeAnnotation?.typeAnnotation;
        if (!annotation) return;

        const type = services
          .program!.getTypeChecker()
          .getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(param));
        if (type.aliasSymbol?.name === 'Readonly') return;
        if ((type.flags & tsm.TypeFlags.Object) === 0) return;
        if (type.getProperties().every(isReadonlyMember)) return;

        context.report({
          node: param,
          messageId: 'mutableProps',
          suggest: [
            {
              messageId: 'wrapReadonly',
              fix: (fixer) =>
                fixer.replaceText(
                  annotation,
                  `Readonly<${context.sourceCode.getText(annotation)}>`,
                ),
            },
          ],
        });
      },
    };
  },
});
