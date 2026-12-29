/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-state-set-during-render
 *
 * A `useState` setter called directly in the component body, with no `if`
 * around it, schedules a render from every render.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import {
  nearestFunction,
  statePair,
  type FunctionNode,
} from '../../utils/render-scope';

type MessageIds = 'setDuringRender';

/** JSX reads a lowercase tag as a DOM element, so a component is not one. */
function isComponentShaped(fn: FunctionNode): boolean {
  let name: string | null | undefined = fn.id?.name;
  if (fn.type !== AST_NODE_TYPES.FunctionDeclaration) {
    const parent = fn.parent;
    name = undefined;
    if (
      parent.type === AST_NODE_TYPES.VariableDeclarator &&
      parent.id.type === AST_NODE_TYPES.Identifier
    )
      name = parent.id.name;
    else if (parent.type === AST_NODE_TYPES.AssignmentExpression) {
      if (parent.left.type === AST_NODE_TYPES.Identifier)
        name = parent.left.name;
      else if (parent.left.type === AST_NODE_TYPES.MemberExpression)
        name = propertyName(parent.left);
    }
  }
  return !!name && /^[^a-z]/.test(name);
}

/** The outermost component-shaped function around `node`. */
function enclosingComponent(node: TSESTree.Node): FunctionNode | null {
  let component: FunctionNode | null = null;
  for (let fn = nearestFunction(node); fn; fn = nearestFunction(fn)) {
    if (isComponentShaped(fn)) component = fn;
  }
  return component;
}

export const noStateSetDuringRender = createRule<[], MessageIds>({
  name: 'no-state-set-during-render',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/no-state-set-during-render.md',
      description:
        'Disallow calling a useState setter unconditionally during render',
    },
    schema: [],
    messages: {
      setDuringRender: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'State Set During Render',
        description: 'This update starts another render, without end',
        severity: 'CRITICAL',
        fix: 'Move the call into an event handler or effect, or derive the value during render',
        documentationLink:
          'https://react.dev/reference/react/useState#im-getting-an-error-too-many-re-renders',
      }),
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          callee.type !== AST_NODE_TYPES.Identifier ||
          node.arguments.length !== 1
        )
          return;
        const component = enclosingComponent(node);
        if (!component || nearestFunction(node) !== component) return;
        const pair = statePair(callee, context.sourceCode);
        if (
          !pair ||
          pair.init.arguments.length !== 1 ||
          nearestFunction(pair.declarator) !== component ||
          pair.declarator.range[0] > node.range[0]
        )
          return;
        for (let p = node.parent!; p !== component; p = p.parent!) {
          if (p.type === AST_NODE_TYPES.IfStatement) return;
        }
        context.report({ node: callee, messageId: 'setDuringRender' });
      },
    };
  },
});
