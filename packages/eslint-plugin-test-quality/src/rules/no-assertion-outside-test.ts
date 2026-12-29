/** Reports an assertion that runs while suites are collected, or at module level of a test file. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import { assertionExecution } from '../utils/assertions';
import {
  chainOf,
  docsUrl,
  enclosingFunction,
  message,
  testCallOf,
  testCallOwning,
} from '../utils/test-ast';

type MessageIds = 'assertionOutsideTest';
const NAME = 'no-assertion-outside-test';
const TYPE_LEVEL = new Set(['expectTypeOf', 'assertType']);

/** The statement whose value is this call's chain, or null if the value is used. */
function statementOf(node: TSESTree.Node): TSESTree.ExpressionStatement | null {
  let child = node;
  for (;;) {
    const parent = child.parent as TSESTree.Node;
    if (parent.type === AST_NODE_TYPES.ExpressionStatement) return parent;
    const inChain =
      (parent.type === AST_NODE_TYPES.MemberExpression &&
        parent.object === child) ||
      (parent.type === AST_NODE_TYPES.CallExpression &&
        parent.callee === child) ||
      parent.type === AST_NODE_TYPES.ChainExpression ||
      parent.type === AST_NODE_TYPES.AwaitExpression ||
      parent.type === AST_NODE_TYPES.TSNonNullExpression;
    if (!inChain) return null;
    child = parent;
  }
}

export const noAssertionOutsideTest = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow assertions outside a test case or hook',
    },
    messages: {
      assertionOutsideTest: message(
        NAME,
        'Assertion outside a test',
        'This assertion runs while the file is loaded, so no test owns its failure',
        'Move it into a test case or a lifecycle hook',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    let hasTests = false;
    const reported = new Set<TSESTree.Node>();
    const topLevel = new Map<TSESTree.Node, boolean>();
    const report = (node: TSESTree.Node): void => {
      if (reported.has(node)) return;
      reported.add(node);
      context.report({ node, messageId: 'assertionOutsideTest' });
    };
    return {
      Program() {
        hasTests = false;
        reported.clear();
        topLevel.clear();
      },
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        const call = testCallOf(sourceCode, node);
        if (call && call.kind !== 'hook') hasTests = true;
        const execution = assertionExecution(sourceCode, node);
        if (!execution) return;
        const root = chainOf(node.callee)?.root.name as string;
        // `expect.fail()`, `expect.assertions(1)` are not assertions on a value.
        if (
          TYPE_LEVEL.has(root) ||
          (root === 'expect' &&
            node.callee.type === AST_NODE_TYPES.MemberExpression &&
            node.callee.object.type === AST_NODE_TYPES.Identifier)
        )
          return;
        const statement = statementOf(node);
        if (!statement) return;
        const fn = enclosingFunction(node);
        if (!fn) {
          topLevel.set(
            statement,
            topLevel.get(statement) === true || execution === 'script',
          );
          return;
        }
        if (testCallOwning(sourceCode, fn)?.kind === 'suite') report(statement);
      },
      'Program:exit'() {
        // A script-capable library at module level of a plain script IS the test.
        for (const [statement, script] of topLevel)
          if (hasTests || !script) report(statement);
      },
    };
  },
});
