/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unguarded-mutation-in-updated-hook
 *
 * Vue: changing a `ref` / `reactive` in `onUpdated` / `updated` triggers another
 * update. Reported when nothing guards the write and its value differs on each
 * run.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isFunctionNode,
  isGlobalReference,
  MessageIcons,
  objectKeyName,
  propertyName,
  resolveModuleBinding,
  variableOf,
} from '@interlace/eslint-devkit';
import { nearestFunction, resolveFunction } from '../../utils/render-scope';

type MessageIds = 'unguardedMutation';
type SourceCode = Readonly<TSESLint.SourceCode>;
type Mutation = TSESTree.AssignmentExpression | TSESTree.UpdateExpression;
interface Target {
  variable: TSESLint.Scope.Variable;
  property: string;
}

/** Calls whose result differs on every run: global → method. */
const CHANGING: Readonly<Record<string, string>> = {
  Date: 'now',
  Math: 'random',
  performance: 'now',
};

function vueExport(node: TSESTree.Node, sourceCode: SourceCode): string | null {
  const binding = resolveModuleBinding(node, sourceCode.getScope(node));
  return binding?.module === 'vue' && binding.path.length === 1
    ? binding.path[0]
    : null;
}

/** `ref.value` or `reactive.prop`: one level only. */
function reactiveTarget(
  node: TSESTree.Node,
  sourceCode: SourceCode,
): Target | null {
  if (
    node.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(node) === null ||
    node.object.type !== AST_NODE_TYPES.Identifier
  )
    return null;
  const variable = variableOf(node.object, sourceCode);
  const def = variable?.defs[0];
  if (
    !variable ||
    def?.type !== 'Variable' ||
    def.node.init?.type !== AST_NODE_TYPES.CallExpression
  )
    return null;
  const kind = vueExport(def.node.init.callee, sourceCode);
  // Checked above: the property has a name.
  const property = propertyName(node)!;
  return kind === 'reactive' || (kind === 'ref' && property === 'value')
    ? { variable, property }
    : null;
}

function isSameTarget(
  node: TSESTree.Node,
  target: Target,
  sourceCode: SourceCode,
): boolean {
  return (
    node.type === AST_NODE_TYPES.MemberExpression &&
    node.object.type === AST_NODE_TYPES.Identifier &&
    variableOf(node.object, sourceCode) === target.variable &&
    propertyName(node) === target.property
  );
}

function changesEveryRun(
  node: TSESTree.Node,
  target: Target,
  sourceCode: SourceCode,
): boolean {
  if (node.type === AST_NODE_TYPES.UpdateExpression) return true;
  if (
    node.type === AST_NODE_TYPES.AssignmentExpression &&
    node.operator !== '='
  )
    return true;
  if (isSameTarget(node, target, sourceCode)) return true;
  if (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    node.callee.object.type === AST_NODE_TYPES.Identifier &&
    CHANGING[node.callee.object.name] === propertyName(node.callee) &&
    isGlobalReference(node.callee.object, sourceCode)
  )
    return true;
  if (isFunctionNode(node)) return false;
  const record = node as unknown as Record<string, unknown>;
  return sourceCode.visitorKeys[node.type]!.flatMap(
    (key) => record[key] as TSESTree.Node | TSESTree.Node[],
  )
    .filter(Boolean)
    .some((child) => changesEveryRun(child!, target, sourceCode));
}

/** `if (…) return;` with no `else`. */
function isGuardClause(statement: TSESTree.Statement): boolean {
  return (
    statement.type === AST_NODE_TYPES.IfStatement &&
    !statement.alternate &&
    terminates(statement.consequent)
  );
}

function terminates(statement: TSESTree.Statement | undefined): boolean {
  switch (statement?.type) {
    case AST_NODE_TYPES.ReturnStatement:
    case AST_NODE_TYPES.ThrowStatement:
    case AST_NODE_TYPES.BreakStatement:
    case AST_NODE_TYPES.ContinueStatement:
      return true;
    case AST_NODE_TYPES.BlockStatement:
      return terminates(statement.body.at(-1));
    default:
      return false;
  }
}

function isGuarded(mutation: Mutation, hook: TSESTree.Node): boolean {
  let child: TSESTree.Node = mutation;
  for (let p = mutation.parent!; p !== hook; child = p, p = p.parent!) {
    if (
      (p.type === AST_NODE_TYPES.IfStatement ||
        p.type === AST_NODE_TYPES.ConditionalExpression) &&
      p.test !== child
    )
      return true;
    if (p.type === AST_NODE_TYPES.LogicalExpression && p.left !== child)
      return true;
    if (p.type === AST_NODE_TYPES.BlockStatement) {
      const index = p.body.indexOf(child as TSESTree.Statement);
      if (p.body.slice(0, index).some(isGuardClause)) return true;
    }
  }
  return false;
}

export const noUnguardedMutationInUpdatedHook = createRule<[], MessageIds>({
  name: 'no-unguarded-mutation-in-updated-hook',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/no-unguarded-mutation-in-updated-hook.md',
      description:
        'Disallow unguarded reactive state mutation in Vue updated hooks',
    },
    schema: [],
    messages: {
      unguardedMutation: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Update Loop',
        description: 'This write triggers the updated hook again',
        severity: 'HIGH',
        fix: 'Guard the write with a condition that becomes false, or use watch()',
        documentationLink:
          'https://vuejs.org/api/composition-api-lifecycle.html#onupdated',
      }),
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    let hooks: Set<TSESTree.Node>;
    let mutations: Mutation[];

    function register(node: TSESTree.Node | undefined): void {
      const fn = node && resolveFunction(node, context.sourceCode);
      if (fn) hooks.add(fn);
    }

    return {
      before() {
        hooks = new Set();
        mutations = [];
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (vueExport(node.callee, context.sourceCode) === 'onUpdated')
          register(node.arguments[0]);
      },
      Property(node: TSESTree.Property) {
        const options = node.parent;
        if (
          objectKeyName(node) !== 'updated' ||
          options.type !== AST_NODE_TYPES.ObjectExpression
        )
          return;
        const owner = options.parent;
        if (
          owner.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
          (owner.type === AST_NODE_TYPES.CallExpression &&
            vueExport(owner.callee, context.sourceCode) === 'defineComponent')
        )
          register(node.value);
      },
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        mutations.push(node);
      },
      UpdateExpression(node: TSESTree.UpdateExpression) {
        mutations.push(node);
      },
      'Program:exit'() {
        const sourceCode = context.sourceCode;
        for (const mutation of mutations) {
          const hook = nearestFunction(mutation);
          if (!hook || !hooks.has(hook)) continue;
          const written =
            mutation.type === AST_NODE_TYPES.UpdateExpression
              ? mutation.argument
              : mutation.left;
          const target = reactiveTarget(written, sourceCode);
          if (!target || isGuarded(mutation, hook)) continue;
          if (
            mutation.type === AST_NODE_TYPES.AssignmentExpression &&
            mutation.operator === '=' &&
            (isSameTarget(mutation.right, target, sourceCode) ||
              !changesEveryRun(mutation.right, target, sourceCode))
          )
            continue;
          context.report({ node: mutation, messageId: 'unguardedMutation' });
        }
      },
    };
  },
});
