/** Reports `assert(x)` from node:assert, which reads like `assert.ok(x)` but hides which check it is. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import { docsUrl, message } from '../utils/test-ast';

type MessageIds = 'bareAssert';
const NAME = 'no-bare-assert-call';

/** Is this specifier the callable `assert` itself? */
function isAssertFunction(
  specifier: TSESTree.ImportClause,
  module: string,
): boolean {
  if (specifier.type === AST_NODE_TYPES.ImportDefaultSpecifier) return true;
  if (
    specifier.type !== AST_NODE_TYPES.ImportSpecifier ||
    specifier.importKind === 'type' ||
    specifier.imported.type !== AST_NODE_TYPES.Identifier
  )
    return false;
  const { name } = specifier.imported;
  return name === 'default' || (name === 'strict' && module === 'assert');
}

export const noBareAssertCall = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: docsUrl(NAME),
      description:
        'Require assert.ok() instead of calling node:assert directly',
    },
    messages: {
      bareAssert: message(
        NAME,
        'Bare assert call',
        'Prefer {{name}}.ok(…) over {{name}}(…)',
        'Call {{name}}.ok so the kind of check is named',
        'LOW',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        const module = node.source.value.replace(/^node:/, '');
        if (
          node.importKind === 'type' ||
          (module !== 'assert' && module !== 'assert/strict')
        )
          return;
        for (const specifier of node.specifiers) {
          if (!isAssertFunction(specifier, module)) continue;
          const [variable] = context.sourceCode.getDeclaredVariables(specifier);
          for (const { identifier } of variable.references) {
            const id = identifier as TSESTree.Identifier;
            const parent = id.parent;
            if (
              parent?.type !== AST_NODE_TYPES.CallExpression ||
              parent.callee !== id
            )
              continue;
            context.report({
              node: id,
              messageId: 'bareAssert',
              data: { name: id.name },
              fix: (fixer) => fixer.insertTextAfter(id, '.ok'),
            });
          }
        }
      },
    };
  },
});
