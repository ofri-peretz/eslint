/** Reports `page.pause()`, `cy.debug()`, `screen.debug()` and friends left in a test. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import {
  bindingOf,
  chainOf,
  docsUrl,
  findVariable,
  message,
} from '../utils/test-ast';

type MessageIds = 'debugCommand';
const NAME = 'no-ui-test-debug-command';
const COMMANDS = new Set([
  'debug',
  'logTestingPlaygroundURL',
  'prettyDOM',
  'logRoles',
]);

export const noUiTestDebugCommand = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    fixable: 'code',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow debugging commands in UI tests',
    },
    messages: {
      debugCommand: message(
        NAME,
        'Debug command in a test',
        'This call pauses the run or dumps the DOM; it belongs to a local debugging session',
        'Remove it',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** The `screen.debug` / `render().debug` / `prettyDOM` family. */
    function testingLibrary(callee: TSESTree.Expression): boolean {
      const chain = chainOf(callee);
      if (!chain) return false;
      const { sourceCode } = context;
      let binding = bindingOf(sourceCode, chain.root);
      const name = chain.names.at(-1) ?? binding.imported;
      // `const view = render(); view.debug()` and `const { debug } = render()`.
      if (binding.local) {
        const def = findVariable(sourceCode, chain.root)?.defs[0];
        const init = def?.type === 'Variable' ? def.node.init : null;
        const origin = init && chainOf(init);
        if (origin) binding = bindingOf(sourceCode, origin.root);
      }
      return (
        !!binding.module?.startsWith('@testing-library/') && COMMANDS.has(name)
      );
    }
    const startsWithCy = (node: TSESTree.Node): boolean =>
      chainOf(node)?.root.name === 'cy';

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        const member =
          callee.type === AST_NODE_TYPES.MemberExpression ? callee : null;
        const method = member ? propertyName(member) : null;
        const found =
          (!!member &&
            method === 'pause' &&
            (startsWithCy(member.object) ||
              (member.object.type === AST_NODE_TYPES.Identifier &&
                member.object.name === 'page'))) ||
          (!!member && method === 'debug' && startsWithCy(member.object)) ||
          testingLibrary(callee);
        if (!found) return;

        let value: TSESTree.Node = node;
        while (
          value.parent?.type === AST_NODE_TYPES.AwaitExpression ||
          value.parent?.type === AST_NODE_TYPES.ChainExpression
        )
          value = value.parent;
        const statement =
          value.parent?.type === AST_NODE_TYPES.ExpressionStatement &&
          value.parent.parent?.type === AST_NODE_TYPES.BlockStatement
            ? value.parent
            : null;
        const rootReceiver =
          member?.object.type === AST_NODE_TYPES.Identifier &&
          ['cy', 'page', 'screen'].includes(member.object.name);
        context.report({
          node: member ? member.property : callee,
          messageId: 'debugCommand',
          fix:
            statement && (!member || rootReceiver)
              ? (fixer) => {
                  const before = context.sourceCode.getTokenBefore(statement, {
                    includeComments: true,
                  });
                  return fixer.removeRange([
                    before!.range[1],
                    statement.range[1],
                  ]);
                }
              : member && !rootReceiver
                ? (fixer) =>
                    fixer.removeRange([member.object.range[1], node.range[1]])
                : null,
        });
      },
    };
  },
});
