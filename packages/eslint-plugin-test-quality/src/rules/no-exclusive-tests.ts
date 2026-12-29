/** Reports `.only`, which silently skips every other test in the file or run. */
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
  message,
  testCallOf,
} from '../utils/test-ast';

type MessageIds = 'exclusive' | 'removeOnly';
const NAME = 'no-exclusive-tests';

export const noExclusiveTests = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow focused (.only) tests and suites',
    },
    messages: {
      exclusive: message(
        NAME,
        'Focused test',
        '.only() makes the runner skip every other test',
        'Remove .only() before committing',
      ),
      removeOnly: 'Remove .only()',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      MemberExpression(node: TSESTree.MemberExpression) {
        if (propertyName(node) !== 'only') return;
        // Find the declaring call this `.only` is part of.
        let top: TSESTree.Node = node;
        while (
          top.parent?.type === AST_NODE_TYPES.MemberExpression &&
          top.parent.object === top
        )
          top = top.parent;
        const call = top.parent;
        if (
          call?.type !== AST_NODE_TYPES.CallExpression &&
          call?.type !== AST_NODE_TYPES.TaggedTemplateExpression
        )
          return;
        const chain = chainOf(node);
        if (!chain) return;
        const declared =
          call.type === AST_NODE_TYPES.CallExpression && call.callee === top;
        if (!declared && call.type === AST_NODE_TYPES.CallExpression) return;
        // Projects re-export their runner, so an import from anywhere counts.
        // A local of the same name counts only when it is the runner extended.
        if (
          bindingOf(context.sourceCode, chain.root).local &&
          !(
            call.type === AST_NODE_TYPES.CallExpression &&
            testCallOf(context.sourceCode, call)
          )
        )
          return;
        if (!/^(describe|context|suite|it|specify|test)$/.test(chain.root.name))
          return;
        context.report({
          node: node.property,
          messageId: 'exclusive',
          suggest: [
            {
              messageId: 'removeOnly',
              fix: (fixer) =>
                fixer.removeRange([node.object.range[1], node.range[1]]),
            },
          ],
        });
      },
    };
  },
});
