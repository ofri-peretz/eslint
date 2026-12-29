/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-debounce-in-render
 *
 * `debounce` / `throttle` called in a component body, a custom hook or a class
 * `render` builds a new timer on every render, so nothing is ever debounced.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import { extendsReactComponent, isReactApi } from '../../utils/react-api';
import {
  isImportedReact,
  lodashExport,
  nearestFunction,
  type FunctionNode,
} from '../../utils/render-scope';

type MessageIds = 'recreatedInComponent' | 'recreatedInClassRender';
type SourceCode = Readonly<TSESLint.SourceCode>;

/** The name a function goes by, looking through `memo` / `forwardRef`. */
function componentName(
  fn: FunctionNode,
  sourceCode: SourceCode,
): string | null {
  let outer: TSESTree.Node = fn;
  for (;;) {
    const call: TSESTree.Node = outer.parent!;
    if (
      call.type !== AST_NODE_TYPES.CallExpression ||
      !call.arguments.includes(outer as TSESTree.CallExpressionArgument)
    )
      break;
    const scope = sourceCode.getScope(call);
    if (
      !isReactApi(call.callee, scope, 'memo') &&
      !isReactApi(call.callee, scope, 'forwardRef')
    )
      break;
    outer = call;
  }
  const parent = outer.parent!;
  const owner =
    parent.type === AST_NODE_TYPES.VariableDeclarator &&
    parent.id.type === AST_NODE_TYPES.Identifier
      ? parent.id.name
      : null;
  return owner ?? fn.id?.name ?? null;
}

function isClassRender(fn: FunctionNode, sourceCode: SourceCode): boolean {
  const member = fn.parent;
  if (
    (member.type !== AST_NODE_TYPES.MethodDefinition &&
      member.type !== AST_NODE_TYPES.PropertyDefinition) ||
    member.static ||
    objectKeyName(member) !== 'render'
  )
    return false;
  const cls = member.parent.parent;
  return extendsReactComponent(cls, sourceCode.getScope(cls));
}

/** `useMemo(debounce(…))` / `useCallback(debounce(…), [])`. */
function isMemoized(
  call: TSESTree.CallExpression,
  component: FunctionNode,
  sourceCode: SourceCode,
): boolean {
  for (let p = call.parent!; p !== component; p = p.parent!) {
    if (p.type !== AST_NODE_TYPES.CallExpression) continue;
    for (const hook of ['useMemo', 'useCallback']) {
      if (
        (p.callee.type === AST_NODE_TYPES.Identifier &&
          p.callee.name === hook) ||
        isImportedReact(p.callee, sourceCode, hook)
      )
        return true;
    }
  }
  return false;
}

/** The ref in `ref.current`, else `null`. */
function refOf(node: TSESTree.Node): TSESTree.Identifier | null {
  return node.type === AST_NODE_TYPES.MemberExpression &&
    node.object.type === AST_NODE_TYPES.Identifier &&
    propertyName(node) === 'current'
    ? node.object
    : null;
}

/** `!ref.current`, `ref.current === null`, `null == ref.current`. */
function isEmptyCheck(
  test: TSESTree.Expression,
  ref: TSESLint.Scope.Variable,
  sourceCode: SourceCode,
): boolean {
  const reads = (node: TSESTree.Node): boolean => {
    const id = refOf(node);
    return id !== null && variableOf(id, sourceCode) === ref;
  };
  if (test.type === AST_NODE_TYPES.UnaryExpression)
    return test.operator === '!' && reads(test.argument);
  if (
    test.type !== AST_NODE_TYPES.BinaryExpression ||
    (test.operator !== '===' && test.operator !== '==')
  )
    return false;
  const left = test.left as TSESTree.Expression;
  const isNull = (node: TSESTree.Node): boolean =>
    node.type === AST_NODE_TYPES.Literal && node.raw === 'null';
  return (
    (reads(left) && isNull(test.right)) || (isNull(left) && reads(test.right))
  );
}

/** `if (!ref.current) ref.current = debounce(…)`, and `??=`. */
function isLazyRefInit(
  call: TSESTree.CallExpression,
  sourceCode: SourceCode,
): boolean {
  const assignment = call.parent!;
  if (
    assignment.type !== AST_NODE_TYPES.AssignmentExpression ||
    (assignment.operator !== '=' && assignment.operator !== '??=')
  )
    return false;
  const id = refOf(assignment.left);
  if (!id) return false;
  const ref = variableOf(id, sourceCode);
  const def = ref?.defs[0];
  if (
    !ref ||
    def?.type !== 'Variable' ||
    def.node.init?.type !== AST_NODE_TYPES.CallExpression ||
    !isImportedReact(def.node.init.callee, sourceCode, 'useRef')
  )
    return false;
  if (assignment.operator === '??=') return true;

  let guarded: TSESTree.Node = assignment.parent;
  if (guarded.type !== AST_NODE_TYPES.ExpressionStatement) return false;
  if (guarded.parent.type === AST_NODE_TYPES.BlockStatement)
    guarded = guarded.parent;
  const branch = guarded.parent!;
  return (
    branch.type === AST_NODE_TYPES.IfStatement &&
    branch.consequent === guarded &&
    isEmptyCheck(branch.test, ref, sourceCode)
  );
}

/** `useRef(debounce(…))`: later renders' timers are discarded unused. */
function isRefInitializer(
  call: TSESTree.CallExpression,
  component: FunctionNode,
  sourceCode: SourceCode,
): boolean {
  for (let p = call.parent!; p !== component; p = p.parent!) {
    if (p.type !== AST_NODE_TYPES.CallExpression) continue;
    return (
      isImportedReact(p.callee, sourceCode, 'useRef') &&
      unwrapTypeSyntax(p.arguments[0]) === call
    );
  }
  return false;
}

export const noDebounceInRender = createRule<[], MessageIds>({
  name: 'no-debounce-in-render',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/no-debounce-in-render.md',
      description:
        'Disallow creating a debounced or throttled function on every render',
    },
    schema: [],
    messages: {
      recreatedInComponent: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Timer Recreated Every Render',
        description: '{{method}} here builds a new function on each render',
        severity: 'HIGH',
        fix: 'Move it outside the component or hook, or wrap it in useMemo',
        documentationLink: 'https://react.dev/reference/react/useMemo',
      }),
      recreatedInClassRender: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Timer Recreated Every Render',
        description:
          '{{method}} in render() builds a new function on each render',
        severity: 'HIGH',
        fix: 'Create it in the constructor or as a class field',
        documentationLink:
          'https://react.dev/reference/react/Component#constructor',
      }),
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const sourceCode = context.sourceCode;
        const method = lodashExport(node.callee, sourceCode);
        if (method !== 'debounce' && method !== 'throttle') return;
        const fn = nearestFunction(node);
        if (!fn) return;

        const name = componentName(fn, sourceCode);
        let messageId: MessageIds;
        if (name !== null && /^([A-Z]|use[A-Z])/.test(name))
          messageId = 'recreatedInComponent';
        else if (isClassRender(fn, sourceCode))
          messageId = 'recreatedInClassRender';
        else return;

        if (
          isMemoized(node, fn, sourceCode) ||
          isLazyRefInit(node, sourceCode) ||
          isRefInitializer(node, fn, sourceCode)
        )
          return;

        context.report({
          node:
            node.callee.type === AST_NODE_TYPES.MemberExpression
              ? node.callee.property
              : node.callee,
          messageId,
          data: { method },
        });
      },
    };
  },
});
