/** Reports two tests with the same title in one suite: a failure report cannot tell them apart. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import {
  children,
  docsUrl,
  isFunction,
  localFunction,
  message,
  staticString,
  testCallOf,
} from '../utils/test-ast';

type MessageIds = 'duplicateTitle';
const NAME = 'no-duplicate-test-title';
/** `if (x) it('a') else it('a')` declares one of the two, never both. */
function inOppositeBranches(a: TSESTree.Node, b: TSESTree.Node): boolean {
  for (let node = a; node.parent; node = node.parent) {
    const { parent } = node;
    if (parent.type !== AST_NODE_TYPES.IfStatement || !parent.alternate)
      continue;
    const other =
      node === parent.consequent ? parent.alternate : parent.consequent;
    if (b.range[0] >= other.range[0] && b.range[1] <= other.range[1])
      return true;
  }
  return false;
}

export const noDuplicateTestTitle = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow duplicate test titles within a suite',
    },
    messages: {
      duplicateTitle: message(
        NAME,
        'Duplicate test title',
        'Another test in this suite has the same title',
        'Rename one so a failure names one test',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      'Program:exit'(program: TSESTree.Program) {
        const { sourceCode } = context;
        const reported = new Set<TSESTree.Node>();
        const expanding = new Set<TSESTree.Node>();
        type Frame = Map<string, TSESTree.Node>;

        const walk = (node: TSESTree.Node, frame: Frame): void => {
          if (isFunction(node)) return;
          if (node.type === AST_NODE_TYPES.CallExpression) {
            const call = testCallOf(sourceCode, node);
            if (call?.kind === 'suite') {
              const skipped = call.modifiers.some(
                (m) => m === 'skip' || m === 'fixme',
              );
              if (call.callback && !skipped)
                walk(call.callback.body, new Map());
              return;
            }
            if (call?.kind === 'test') {
              const idle = call.modifiers.some(
                (m) => m === 'skip' || m === 'fixme',
              );
              if (!idle) check(node, call.title, frame);
              return;
            }
            if (call) return;
            const helper = localFunction(sourceCode, node.callee);
            if (helper && !expanding.has(helper)) {
              expanding.add(helper);
              walk(helper.body, frame);
              expanding.delete(helper);
            }
          }
          for (const child of children(sourceCode, node)) walk(child, frame);
        };

        const check = (
          node: TSESTree.CallExpression,
          titleNode: TSESTree.Node | null,
          frame: Frame,
        ): void => {
          const title = staticString(titleNode);
          if (title === null || !titleNode) return;
          // `%s` / `$name` titles of a table are completed per row.
          if (
            node.callee.type === AST_NODE_TYPES.CallExpression &&
            /[%$]/.test(title)
          )
            return;
          const original = frame.get(title);
          if (!original) {
            frame.set(title, titleNode);
            return;
          }
          if (
            inOppositeBranches(original, titleNode) ||
            reported.has(titleNode)
          )
            return;
          reported.add(titleNode);
          context.report({ node: titleNode, messageId: 'duplicateTitle' });
        };

        walk(program, new Map());
      },
    };
  },
});
