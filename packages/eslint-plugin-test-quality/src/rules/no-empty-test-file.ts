/** Reports a `*.test.*` / `*.spec.*` file that declares no test. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import { chainOf, docsUrl, message } from '../utils/test-ast';

type MessageIds = 'missingTest';
const NAME = 'no-empty-test-file';
// The name is the only thing that says an empty file was meant to hold tests.
const TEST_FILE =
  /(\.(test|spec|cy|e2e)|\.e2e-spec)\.[cm]?[jt]sx?$|[\\/]__tests__[\\/]/;

export const noEmptyTestFile = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow test files without a test',
    },
    messages: {
      missingTest: message(
        NAME,
        'Test file without tests',
        'This file is named as a test but declares none, so it checks nothing',
        'Add a test or delete the file',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    let hasTest = false;
    const declares = (callee: TSESTree.Node): void => {
      const chain = chainOf(callee);
      if (!chain) return;
      const { root, names } = chain;
      hasTest ||=
        /^([fx]?it|[fx]?test|x?specify)$/.test(root.name) ||
        (root.name === 'Deno' && names[0] === 'test') ||
        (/tester$/i.test(root.name) && names[0] === 'run');
    };
    return {
      Program() {
        hasTest = false;
      },
      CallExpression(node: TSESTree.CallExpression) {
        declares(node.callee);
      },
      TaggedTemplateExpression(node: TSESTree.TaggedTemplateExpression) {
        declares(node.tag);
      },
      'Program:exit'() {
        if (!hasTest && TEST_FILE.test(context.filename))
          context.report({
            loc: { line: 1, column: 0 },
            messageId: 'missingTest',
          });
      },
    };
  },
});
