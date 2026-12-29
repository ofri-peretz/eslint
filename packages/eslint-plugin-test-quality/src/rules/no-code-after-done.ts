/** Reports statements that run after a test has called `done()`. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import {
  children,
  docsUrl,
  findVariable,
  isFunction,
  message,
  some,
  testCallOf,
} from '../utils/test-ast';

type MessageIds = 'afterDone';
const NAME = 'no-code-after-done';
const LOOPS = new Set<string>([
  AST_NODE_TYPES.ForStatement,
  AST_NODE_TYPES.ForInStatement,
  AST_NODE_TYPES.ForOfStatement,
  AST_NODE_TYPES.WhileStatement,
  AST_NODE_TYPES.DoWhileStatement,
]);
const EFFECTS = new Set<string>([
  AST_NODE_TYPES.CallExpression,
  AST_NODE_TYPES.NewExpression,
  AST_NODE_TYPES.AwaitExpression,
  AST_NODE_TYPES.AssignmentExpression,
]);

export const noCodeAfterDone = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow code after the done() callback of a test',
    },
    messages: {
      afterDone: message(
        NAME,
        'Code after done()',
        'The test is already over here, so failures of this code are lost or land on another test',
        'Move it before the call to done',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** The first thing inside `node` that does something when it runs. */
    const effect = (node: TSESTree.Node): TSESTree.Node | null => {
      if (isFunction(node)) return null;
      if (
        node.type === AST_NODE_TYPES.ExpressionStatement ||
        node.type === AST_NODE_TYPES.ThrowStatement
      )
        return node;
      if (
        node.type === AST_NODE_TYPES.VariableDeclaration ||
        node.type === AST_NODE_TYPES.ReturnStatement
      )
        return some(context.sourceCode, node, (n) => EFFECTS.has(n.type))
          ? node
          : null;
      for (const child of children(context.sourceCode, node)) {
        const found = effect(child);
        if (found) return found;
      }
      return null;
    };

    /** What runs after the statement holding `call`, on the same path. */
    const after = (call: TSESTree.CallExpression): TSESTree.Node | null => {
      let current: TSESTree.Node = call;
      while (current.type !== AST_NODE_TYPES.ExpressionStatement) {
        const up: TSESTree.Node = current.parent as TSESTree.Node;
        // `return done()` and `() => done()` leave nothing behind.
        if (isFunction(up) || up.type === AST_NODE_TYPES.ReturnStatement)
          return null;
        if (up.type === AST_NODE_TYPES.BlockStatement) break;
        current = up;
      }
      while (!isFunction(current.parent as TSESTree.Node)) {
        let parent = current.parent as TSESTree.Node;
        let list: TSESTree.Statement[] = [];
        if (parent.type === AST_NODE_TYPES.BlockStatement) list = parent.body;
        else if (parent.type === AST_NODE_TYPES.SwitchCase) {
          const { cases } = parent.parent as TSESTree.SwitchStatement;
          list = cases
            .slice(cases.indexOf(parent))
            .flatMap((c) => c.consequent);
          parent = parent.parent as TSESTree.Node;
        }
        let jumped = false;
        for (const next of list.slice(
          list.indexOf(current as TSESTree.Statement) + 1,
        )) {
          if (next.type === AST_NODE_TYPES.BreakStatement) {
            jumped = true;
            break;
          }
          const found = effect(next);
          if (found) return found;
          if (
            next.type === AST_NODE_TYPES.ReturnStatement ||
            next.type === AST_NODE_TYPES.ContinueStatement
          )
            return null;
        }
        // Past a `break` the path resumes after the switch or loop.
        if (jumped)
          while (
            parent.type !== AST_NODE_TYPES.SwitchStatement &&
            !LOOPS.has(parent.type)
          )
            parent = parent.parent as TSESTree.Node;
        else if (LOOPS.has(parent.type)) return null;
        if (
          parent.type === AST_NODE_TYPES.TryStatement &&
          parent.finalizer &&
          parent.finalizer !== current
        ) {
          const found = effect(parent.finalizer);
          if (found) return found;
        }
        current = parent;
      }
      return null;
    };

    return {
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        const test = testCallOf(context.sourceCode, node);
        const done = test?.callback?.params[0];
        if (test?.kind !== 'test' || done?.type !== AST_NODE_TYPES.Identifier)
          return;
        const variable = findVariable(context.sourceCode, done);
        // One finding per test: the first call to `done` with code after it.
        for (const { identifier } of variable!.references) {
          const { parent } = identifier as TSESTree.Identifier;
          if (
            parent?.type !== AST_NODE_TYPES.CallExpression ||
            parent.callee !== identifier
          )
            continue;
          const next = after(parent);
          if (next) {
            context.report({ node: next, messageId: 'afterDone' });
            return;
          }
        }
      },
    };
  },
});
