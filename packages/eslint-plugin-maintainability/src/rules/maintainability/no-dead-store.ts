/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-dead-store
 * A value written to a local variable that no path reads: it is overwritten
 * first, or the function ends. Liveness is computed backwards over the code
 * path segments. Variables shared with a closure and read somewhere, and writes
 * a `catch` or `finally` could observe, are left alone.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'deadStore';
type RuleOptions = [];
type Variable = TSESLint.Scope.Variable;
type Segment = TSESLint.CodePathSegment;
type Operation =
  | { read: Variable }
  | { write: Variable; node: TSESTree.Identifier; candidate: boolean };

/** `0`, `''`, `null`, `-1`, `[]`, `{}`: a declaration placeholder. */
function isPlaceholder(node: TSESTree.Expression): boolean {
  const value = unwrapTypeSyntax(node) as TSESTree.Expression;
  switch (value.type) {
    case AST_NODE_TYPES.Literal:
      return [null, true, false, 0, 1, ''].includes(value.value as never);
    case AST_NODE_TYPES.Identifier:
      return value.name === 'undefined';
    case AST_NODE_TYPES.UnaryExpression:
      return isPlaceholder(value.argument);
    case AST_NODE_TYPES.ArrayExpression:
      return value.elements.length === 0;
    case AST_NODE_TYPES.ObjectExpression:
      return value.properties.length === 0;
    default:
      return false;
  }
}

/** The identifiers a pattern writes, or nothing if it has a rest element. */
function targets(pattern: TSESTree.Node): TSESTree.Identifier[] {
  switch (pattern.type) {
    case AST_NODE_TYPES.Identifier:
      return [pattern];
    case AST_NODE_TYPES.ArrayPattern:
      return pattern.elements.flatMap((element) =>
        element ? targets(element) : [],
      );
    case AST_NODE_TYPES.ObjectPattern:
      // `const { a, ...rest }`: the unread `a` shapes `rest`.
      return pattern.properties.some(
        (property) => property.type === AST_NODE_TYPES.RestElement,
      )
        ? []
        : pattern.properties.flatMap((property) =>
            targets((property as TSESTree.Property).value),
          );
    default:
      return [];
  }
}

/** Could an exception thrown after this write still expose it? */
function isObservableOnThrow(variable: Variable, node: TSESTree.Node): boolean {
  let child: TSESTree.Node = node;
  for (let parent = child.parent; parent; parent = parent.parent) {
    if (
      parent.type === AST_NODE_TYPES.TryStatement &&
      parent.block === child &&
      variable.references.some(
        (reference) =>
          reference.isRead() &&
          (reference.identifier.range[0] < parent.block.range[0] ||
            reference.identifier.range[1] > parent.block.range[1]),
      )
    )
      return true;
    child = parent;
  }
  return false;
}

export const noDeadStore = createRule<RuleOptions, MessageIds>({
  name: 'no-dead-store',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-dead-store.md',
      description: 'Disallow assigned values that are never read',
    },
    messages: {
      deadStore: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Dead store',
        description: 'The value assigned to `{{name}}` is never read',
        severity: 'LOW',
        fix: 'Delete the assignment, or use the value before overwriting it',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-dead-store.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let references: Map<TSESTree.Node, TSESLint.Scope.Reference>;
    let tracked: Map<Variable, boolean>;
    let operations: Map<Segment, Operation[]>;
    let segments: Set<Segment>;
    let paths: Set<Segment>[];
    let usesEval: boolean;
    /** A local that only its own function reads and writes. */
    function isTracked(variable: Variable): boolean {
      let result = tracked.get(variable);
      if (result === undefined) {
        const { scope } = variable;
        result =
          !variable.name.startsWith('_') &&
          scope.type !== 'global' &&
          scope.type !== 'module' &&
          scope.type !== 'tsModule' &&
          // Sloppy-mode `arguments[0]` aliases the parameter.
          !(
            variable.defs[0]?.type === 'Parameter' &&
            (scope.set.get('arguments')?.references.length ?? 0) > 0
          ) &&
          // Never read anywhere: no closure can observe the value either.
          (!variable.references.some((reference) => reference.isRead()) ||
            variable.references.every(
              (reference) =>
                reference.from.variableScope === scope.variableScope,
            ));
        tracked.set(variable, result);
      }
      return result;
    }

    function record(operation: Operation): void {
      for (const segment of paths[paths.length - 1]) {
        operations.get(segment)!.push(operation);
      }
    }

    function write(
      pattern: TSESTree.Node,
      value: TSESTree.Expression | null | undefined,
      isDeclaration: boolean,
    ): void {
      for (const node of targets(pattern)) {
        const variable = references.get(node)?.resolved;
        if (!variable || !isTracked(variable)) continue;
        const skipped =
          value !== undefined &&
          value !== null &&
          (isDeclaration
            ? isPlaceholder(value)
            : value.type === AST_NODE_TYPES.Literal && value.raw === 'null');
        record({
          write: variable,
          node,
          candidate: !skipped && !isObservableOnThrow(variable, node),
        });
      }
    }

    /** Variables live on entry to `segment`, given those live on exit. */
    function transfer(
      segment: Segment,
      live: Set<Variable>,
      onWrite?: (
        operation: Extract<Operation, { write: Variable }>,
        isLive: boolean,
      ) => void,
    ): Set<Variable> {
      const ops = operations.get(segment)!;
      for (let index = ops.length - 1; index >= 0; index -= 1) {
        const operation = ops[index];
        if ('read' in operation) {
          live.add(operation.read);
        } else {
          onWrite?.(operation, live.has(operation.write));
          live.delete(operation.write);
        }
      }
      return live;
    }

    function report(): void {
      const liveIn = new Map<Segment, Set<Variable>>();
      const liveOut = (segment: Segment): Set<Variable> => {
        const live = new Set<Variable>();
        for (const next of segment.nextSegments) {
          for (const variable of liveIn.get(next) ?? []) live.add(variable);
        }
        return live;
      };
      const ordered = [...segments].reverse();
      // Sets only grow, so this reaches a fixpoint.
      for (let changed = true; changed;) {
        changed = false;
        for (const segment of ordered) {
          const live = transfer(segment, liveOut(segment));
          if (live.size !== (liveIn.get(segment)?.size ?? 0)) {
            liveIn.set(segment, live);
            changed = true;
          }
        }
      }

      // One write can sit in several segments; it is dead only if dead in all.
      const dead = new Map<TSESTree.Identifier, string>();
      const alive = new Set<TSESTree.Identifier>();
      for (const segment of segments) {
        transfer(segment, liveOut(segment), (operation, isLive) => {
          if (isLive || !operation.candidate) alive.add(operation.node);
          else dead.set(operation.node, operation.write.name);
        });
      }
      for (const [node, name] of dead) {
        if (!alive.has(node))
          context.report({ node, messageId: 'deadStore', data: { name } });
      }
    }

    const start = (segment: Segment): void => {
      segments.add(segment);
      operations.set(segment, []);
      paths[paths.length - 1].add(segment);
    };
    const end = (segment: Segment): void => {
      paths[paths.length - 1].delete(segment);
    };

    return {
      before() {
        references = new Map();
        tracked = new Map();
        operations = new Map();
        segments = new Set();
        paths = [];
        usesEval = false;
      },
      onCodePathStart() {
        paths.push(new Set());
      },
      onCodePathEnd() {
        paths.pop();
      },
      onCodePathSegmentStart: start,
      onCodePathSegmentEnd: end,

      Program(program: TSESTree.Program) {
        const visit = (scope: TSESLint.Scope.Scope): void => {
          for (const reference of scope.references)
            references.set(reference.identifier, reference);
          scope.childScopes.forEach(visit);
        };
        visit(context.sourceCode.getScope(program));
      },

      Identifier(node: TSESTree.Identifier) {
        if (node.name === 'eval') usesEval = true;
        const reference = references.get(node);
        const variable = reference?.resolved;
        if (variable && reference.isRead() && isTracked(variable))
          record({ read: variable });
      },
      JSXIdentifier(node: TSESTree.JSXIdentifier) {
        // An attribute or property name is not a use of the variable.
        const { parent } = node;
        if (
          parent.type === AST_NODE_TYPES.JSXAttribute ||
          parent.type === AST_NODE_TYPES.JSXNamespacedName ||
          (parent.type === AST_NODE_TYPES.JSXMemberExpression &&
            parent.property === node)
        )
          return;
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(node);
        while (scope && !scope.set.has(node.name)) scope = scope.upper;
        const variable = scope?.set.get(node.name);
        if (variable && isTracked(variable)) record({ read: variable });
      },

      'VariableDeclarator:exit'(node: TSESTree.VariableDeclarator) {
        if (node.init) write(node.id, node.init, true);
      },
      'AssignmentExpression:exit'(node: TSESTree.AssignmentExpression) {
        write(node.left, node.right, false);
      },
      'UpdateExpression:exit'(node: TSESTree.UpdateExpression) {
        // `n++` whose own value is used is not a store worth naming.
        if (node.parent.type === AST_NODE_TYPES.ExpressionStatement)
          write(node.argument, undefined, false);
      },

      'Program:exit'() {
        if (!usesEval) report();
      },
    };
  },
});
