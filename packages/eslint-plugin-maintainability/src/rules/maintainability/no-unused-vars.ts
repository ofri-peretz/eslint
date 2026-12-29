/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unused-vars
 * A local variable or function that is declared and never read. Module and
 * global declarations, parameters, imports and classes belong to other rules.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unusedVariable' | 'unusedFunction';
type RuleOptions = [];
type Scope = TSESLint.Scope.Scope;
type Variable = TSESLint.Scope.Variable;

/** `const { a, ...rest } = o` omits `a` from `rest`; that is a use. */
function isRestSibling(name: TSESTree.Node): boolean {
  const property = name.parent;
  return (
    property?.type === AST_NODE_TYPES.Property &&
    property.shorthand &&
    property.parent.type === AST_NODE_TYPES.ObjectPattern &&
    property.parent.properties.some(
      (sibling) => sibling.type === AST_NODE_TYPES.RestElement,
    )
  );
}

export const noUnusedVars = createRule<RuleOptions, MessageIds>({
  name: 'no-unused-vars',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unused-vars.md',
      description: 'Disallow local variables and functions that are never read',
    },
    messages: {
      unusedVariable: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unused variable',
        description: 'The local variable `{{name}}` is never read',
        severity: 'LOW',
        fix: 'Delete the declaration, keeping any side effect of its value',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unused-vars.md',
      }),
      unusedFunction: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unused function',
        description: 'The local function `{{name}}` is never used',
        severity: 'LOW',
        fix: 'Delete the function',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unused-vars.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `<Foo />` reads `Foo`, which the TS scope manager does not record. */
    let jsxNames = new Set<string>();

    function isUsed(variable: Variable): boolean {
      const [def] = variable.defs;
      if ((variable as { eslintUsed?: boolean }).eslintUsed) return true;
      return variable.references.some((reference) => {
        if (!reference.isRead() && !reference.isTypeReference) return false;
        const { parent } = reference.identifier;
        // `a += 1;` and `a++;` read only to write back.
        if (
          (parent?.type === AST_NODE_TYPES.UpdateExpression ||
            (parent?.type === AST_NODE_TYPES.AssignmentExpression &&
              parent.left === reference.identifier)) &&
          parent.parent?.type === AST_NODE_TYPES.ExpressionStatement
        )
          return false;
        // A function calling only itself is still unused.
        return !(
          def.type === 'FunctionName' &&
          reference.identifier.range[0] >= def.node.range[0] &&
          reference.identifier.range[1] <= def.node.range[1]
        );
      });
    }

    function visit(scope: Scope): void {
      const isLocal =
        scope.type !== 'module' &&
        scope.type !== 'global' &&
        scope.type !== 'tsModule';
      if (isLocal) {
        for (const variable of scope.variables) {
          const [def] = variable.defs;
          if (def?.type !== 'Variable' && def?.type !== 'FunctionName')
            continue;
          // The name of a function expression is for stack traces.
          if (scope.type === 'function-expression-name') continue;
          if (
            variable.name.startsWith('_') ||
            jsxNames.has(variable.name) ||
            isRestSibling(def.name) ||
            isUsed(variable)
          )
            continue;
          context.report({
            node: def.name,
            messageId:
              def.type === 'FunctionName' ? 'unusedFunction' : 'unusedVariable',
            data: { name: variable.name },
          });
        }
      }
      for (const child of scope.childScopes) visit(child);
    }

    return {
      before() {
        jsxNames = new Set();
      },
      JSXIdentifier(node: TSESTree.JSXIdentifier) {
        jsxNames.add(node.name);
      },
      'Program:exit'(program: TSESTree.Program) {
        visit(context.sourceCode.getScope(program));
      },
    };
  },
});
