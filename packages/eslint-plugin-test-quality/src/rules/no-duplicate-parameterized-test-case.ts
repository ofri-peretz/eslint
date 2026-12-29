/** Reports two identical rows in an `.each` table: the second run proves nothing new. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import { datasetOf, docsUrl, message, sameTokens } from '../utils/test-ast';

type MessageIds = 'duplicate';
const NAME = 'no-duplicate-parameterized-test-case';

export const noDuplicateParameterizedTestCase = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    fixable: 'code',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow duplicate rows in a parameterized test',
    },
    messages: {
      duplicate: message(
        NAME,
        'Duplicate test case',
        'This row repeats an earlier one, so one of the cases you meant to cover is missing or this one is noise',
        'Remove it, or change it to the case you meant',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        const dataset = datasetOf(sourceCode, node);
        if (dataset?.type !== AST_NODE_TYPES.ArrayExpression) return;
        const seen: TSESTree.Expression[] = [];
        for (const row of dataset.elements) {
          if (!row || row.type === AST_NODE_TYPES.SpreadElement) continue;
          if (!seen.some((other) => sameTokens(sourceCode, other, row))) {
            seen.push(row);
            continue;
          }
          const comma = sourceCode.getTokenBefore(row);
          const removable =
            comma?.value === ',' &&
            sourceCode.getCommentsInside(dataset).length === 0;
          context.report({
            node: row,
            messageId: 'duplicate',
            fix: removable
              ? (fixer) => fixer.removeRange([comma.range[0], row.range[1]])
              : null,
          });
        }
      },
    };
  },
});
