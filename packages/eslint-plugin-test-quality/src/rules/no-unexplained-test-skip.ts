/** Reports a skipped test or suite with no comment saying why. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  objectKeyName,
  staticString,
} from '@interlace/eslint-devkit';
import {
  bindingOf,
  chainOf,
  docsUrl,
  message,
  some,
  testCallOf,
  type FunctionNode,
} from '../utils/test-ast';

type MessageIds = 'unexplained';
const NAME = 'no-unexplained-test-skip';

export const noUnexplainedTestSkip = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow skipping tests without an explanation',
    },
    messages: {
      unexplained: message(
        NAME,
        'Unexplained skipped test',
        'Nobody will know why this is skipped or when it can come back',
        'Delete it, or add a comment next to it that says why',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const explained = (node: TSESTree.Node): boolean =>
      context.sourceCode
        .getAllComments()
        .some(
          (c) =>
            Math.abs(c.loc.end.line - node.loc.start.line) <= 1 &&
            /\p{L}/u.test(c.value),
        );
    const report = (node: TSESTree.Node): void => {
      if (!explained(node)) context.report({ node, messageId: 'unexplained' });
    };
    const isEmptySkip = (node: TSESTree.Node | undefined): boolean =>
      !node || staticString(node) === '';

    /** node:test: `{ skip: true }` and a bare `t.skip()`. */
    function nodeTestSkips(
      node: TSESTree.CallExpression,
      callback: FunctionNode,
    ): void {
      for (const argument of node.arguments)
        if (argument.type === AST_NODE_TYPES.ObjectExpression)
          for (const p of argument.properties)
            if (
              p.type === AST_NODE_TYPES.Property &&
              objectKeyName(p) === 'skip' &&
              ((p.value.type === AST_NODE_TYPES.Literal &&
                p.value.value === true) ||
                staticString(p.value as TSESTree.Node) === '')
            )
              report(p);
      const [param] = callback.params;
      if (param?.type !== AST_NODE_TYPES.Identifier) return;
      some(context.sourceCode, callback.body, (child) => {
        if (child.type !== AST_NODE_TYPES.CallExpression) return false;
        const chain = chainOf(child.callee);
        if (
          chain?.root.name === param.name &&
          chain.names.join('.') === 'skip' &&
          isEmptySkip(child.arguments[0])
        )
          report(child.callee);
        return false;
      });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        const call = testCallOf(sourceCode, node);
        if (!call || call.kind === 'hook') return;
        if (
          call.callback &&
          bindingOf(sourceCode, call.root).module === 'node:test'
        )
          nodeTestSkips(node, call.callback);
        const skipped =
          call.name.startsWith('x') || call.modifiers.includes('skip');
        // `test.skip(isWebkit, 'why')` is a condition with its reason.
        const declares = !!call.callback || staticString(call.title) !== null;
        if (skipped && declares) report(node.callee);
      },
    };
  },
});
