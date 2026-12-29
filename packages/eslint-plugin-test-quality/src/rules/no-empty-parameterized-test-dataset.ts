/** Reports `it.each([])`: the test is declared and its body never runs. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import { datasetOf, docsUrl, findVariable, message } from '../utils/test-ast';

type MessageIds = 'emptyDataset';
const NAME = 'no-empty-parameterized-test-dataset';

export const noEmptyParameterizedTestDataset = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow parameterized tests with no cases',
    },
    messages: {
      emptyDataset: message(
        NAME,
        'Empty test table',
        'This parameterized test has no cases, so its body never runs',
        'Add the cases, or remove the test',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const isEmptyArray = (node: TSESTree.Node | null | undefined): boolean => {
      if (!node) return false;
      const value = unwrapTypeSyntax(node);
      return (
        value.type === AST_NODE_TYPES.ArrayExpression &&
        value.elements.length === 0
      );
    };
    /** A variable that is still the empty array it was given. */
    function stillEmpty(id: TSESTree.Identifier): boolean {
      const variable = findVariable(context.sourceCode, id);
      const def = variable?.defs[0];
      if (!variable || def?.type !== 'Variable') return false;
      const { init } = def.node as TSESTree.VariableDeclarator;
      // Any other mention before the table (push, reassignment) may fill it.
      return (
        isEmptyArray(init) &&
        variable.references.every(
          (r) =>
            r.identifier === id ||
            r.init ||
            r.identifier.range[0] > id.range[0],
        ) &&
        variable.references.every((r) => r.init || !r.isWrite())
      );
    }
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const dataset = datasetOf(context.sourceCode, node);
        if (!dataset) return;
        if (
          isEmptyArray(dataset) ||
          (dataset.type === AST_NODE_TYPES.Identifier && stillEmpty(dataset))
        )
          context.report({ node: dataset, messageId: 'emptyDataset' });
      },
    };
  },
});
