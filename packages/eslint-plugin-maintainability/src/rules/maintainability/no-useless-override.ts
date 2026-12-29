/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-override
 * A method that only forwards its rest parameter to the same `super` method says
 * what inheritance already does. Anything that changes the signature (other
 * parameters, modifiers, decorators, `async`) keeps it; in TypeScript, type
 * information has to prove the signatures are equal. Constructors belong to
 * `no-useless-constructor`.
 */
import type * as ts from 'typescript';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  propertyName,
  variableOf,
  hasParserServices,
} from '@interlace/eslint-devkit';

const TS_FILE = /\.[cm]?tsx?$/;

type MessageIds = 'uselessOverride';
type RuleOptions = [];

export const noUselessOverride = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-override',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-override.md',
      description:
        'Disallow methods that only forward `...args` to the same `super` method',
    },
    messages: {
      uselessOverride: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless override',
        description: '`{{name}}` only forwards to the parent',
        severity: 'LOW',
        fix: 'Delete the member',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-override.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The name a key evaluates to, or `undefined` when only running it says. */
    function keyOf(
      key: TSESTree.Node,
      computed: boolean,
      seen = new Set<unknown>(),
    ): string | undefined {
      if (!computed && key.type === AST_NODE_TYPES.Identifier) return key.name;
      if (key.type === AST_NODE_TYPES.Literal) return String(key.value);
      if (key.type === AST_NODE_TYPES.TemplateLiteral)
        return key.expressions.length === 0
          ? // Only a tagged template can have no cooked text.
            (key.quasis[0].value.cooked as string)
          : undefined;
      if (
        key.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(key) !== null &&
        key.object.type === AST_NODE_TYPES.Identifier &&
        key.object.name === 'Symbol' &&
        isGlobalReference(key.object, context.sourceCode)
      )
        return `@@${propertyName(key)}`;
      if (key.type !== AST_NODE_TYPES.Identifier) return undefined;
      const variable = variableOf(key, context.sourceCode);
      const def = variable?.defs[0];
      if (
        !def ||
        seen.has(variable) ||
        def.node.type !== AST_NODE_TYPES.VariableDeclarator ||
        def.node.parent.kind !== 'const' ||
        def.node.id !== def.name ||
        !def.node.init
      )
        return undefined;
      seen.add(variable);
      return keyOf(def.node.init, true, seen);
    }

    /** Removing this member could expose another definition of the name. */
    const isRedefined = (
      node: TSESTree.MethodDefinition,
      name: string,
    ): boolean =>
      (node.parent as TSESTree.ClassBody).body.some((member) => {
        if (
          member === node ||
          member.type !== AST_NODE_TYPES.MethodDefinition ||
          member.kind === 'constructor' ||
          member.static !== node.static
        )
          return false;
        const other = keyOf(member.key, member.computed);
        return other === name || other === undefined;
      });

    /**
     * In TypeScript a forwarder can narrow the signature or widen visibility, so
     * only type information can prove the parent already says the same.
     */
    function hasSameSignature(
      node: TSESTree.MethodDefinition,
      callee: TSESTree.MemberExpression,
    ): boolean {
      const services = context.sourceCode.parserServices;
      if (
        !hasParserServices(context) ||
        !services?.program ||
        !services.getTypeAtLocation ||
        !services.getSymbolAtLocation ||
        !services.esTreeNodeToTSNodeMap
      )
        return false;
      const checker = services.program.getTypeChecker();
      const [inherited, overload] = services
        .getTypeAtLocation(callee)
        .getCallSignatures();
      const declaration = inherited?.getDeclaration() as
        | (ts.SignatureDeclaration & { modifiers?: ts.NodeArray<ts.Node> })
        | undefined;
      const member = services.getSymbolAtLocation(callee.property);
      const own = checker.getSignatureFromDeclaration(
        services.esTreeNodeToTSNodeMap.get(node) as ts.SignatureDeclaration,
      );
      if (
        !declaration ||
        !own ||
        overload ||
        inherited.typeParameters?.length ||
        !member?.declarations?.includes(declaration) ||
        declaration.modifiers?.some((modifier) =>
          /^(?:private|protected)$/.test(modifier.getText()),
        ) ||
        !declaration.parameters[0]?.dotDotDotToken
      )
        return false;
      const [theirs, extra] = inherited.getParameters();
      return (
        !extra &&
        checker.getTypeOfSymbol(own.getParameters()[0]) ===
          checker.getTypeOfSymbol(theirs) &&
        own.getReturnType() === inherited.getReturnType()
      );
    }

    return {
      MethodDefinition(node: TSESTree.MethodDefinition) {
        const { value } = node;
        if (
          node.kind !== 'method' ||
          node.accessibility ||
          node.optional ||
          node.decorators?.length ||
          !(node.parent.parent as TSESTree.ClassDeclaration).superClass ||
          value.type !== AST_NODE_TYPES.FunctionExpression ||
          value.async ||
          value.generator ||
          value.returnType ||
          value.typeParameters ||
          value.params.length !== 1 ||
          value.body.body.length !== 1
        )
          return;
        // Only `...args` forwarded as is keeps omitted and extra arguments.
        const [param] = value.params;
        const [statement] = value.body.body;
        if (
          param.type !== AST_NODE_TYPES.RestElement ||
          param.argument.type !== AST_NODE_TYPES.Identifier ||
          param.decorators?.length ||
          statement.type !== AST_NODE_TYPES.ReturnStatement
        )
          return;
        const call = statement.argument;
        if (
          call?.type !== AST_NODE_TYPES.CallExpression ||
          call.optional ||
          call.typeArguments ||
          call.arguments.length !== 1
        )
          return;
        const [arg] = call.arguments;
        const { callee } = call;
        if (
          arg.type !== AST_NODE_TYPES.SpreadElement ||
          arg.argument.type !== AST_NODE_TYPES.Identifier ||
          arg.argument.name !== param.argument.name ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          callee.object.type !== AST_NODE_TYPES.Super
        )
          return;
        const name = keyOf(node.key, node.computed);
        if (
          name === undefined ||
          keyOf(callee.property, callee.computed) !== name ||
          // An instance `constructor` member, or a static `name`, hides a built-in.
          (name === 'constructor' && !node.static) ||
          (node.static && (name === 'name' || name === 'length')) ||
          isRedefined(node, name) ||
          ((node.override || TS_FILE.test(context.physicalFilename)) &&
            !hasSameSignature(node, callee))
        )
          return;
        context.report({
          node: node.key,
          messageId: 'uselessOverride',
          data: { name: context.sourceCode.getText(node.key) },
        });
      },
    };
  },
});
