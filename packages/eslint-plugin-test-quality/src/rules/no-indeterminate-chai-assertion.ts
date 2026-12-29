/** Reports a chai chain that can pass for more than one reason, e.g. `not.throw(TypeError)`. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { docsUrl, message } from '../utils/test-ast';

type MessageIds = 'indeterminate';
const NAME = 'no-indeterminate-chai-assertion';

interface Link {
  id: TSESTree.Node;
  name: string;
  args: TSESTree.CallExpressionArgument[] | null;
}

/** The chain of a statement, root first. */
function links(expression: TSESTree.Node): Link[] {
  const out: Link[] = [];
  let args: TSESTree.CallExpressionArgument[] | null = null;
  let current = expression;
  for (;;) {
    if (
      current.type === AST_NODE_TYPES.MemberExpression &&
      propertyName(current) !== null
    ) {
      out.unshift({
        id: current.property,
        name: propertyName(current)!,
        args,
      });
      args = null;
      current = current.object;
    } else if (current.type === AST_NODE_TYPES.CallExpression) {
      args = current.arguments;
      current = current.callee;
    } else {
      if (current.type === AST_NODE_TYPES.Identifier)
        out.unshift({ id: current, name: current.name, args });
      return out;
    }
  }
}

type Condition = (args: Link['args']) => boolean;
const any: Condition = () => true;
const PAIRS: Array<[string, string, Condition]> = [
  ['not', 'throw', (a) => !!a && a.length > 0],
  ['not', 'include', (a) => a?.[0]?.type === AST_NODE_TYPES.ObjectExpression],
  ['not', 'property', (a) => !!a && a.length > 1],
  ['not', 'ownPropertyDescriptor', (a) => !!a && a.length > 1],
  ['not', 'members', any],
  ['change', 'by', any],
  ['not', 'increase', any],
  ['not', 'decrease', any],
  ['not', 'by', any],
  ['not', 'finite', any],
];

export const noIndeterminateChaiAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description:
        'Disallow chai assertions that can succeed for more than one reason',
    },
    messages: {
      indeterminate: message(
        NAME,
        'Indeterminate assertion',
        '"{{first}}…{{second}}" passes for several unrelated outcomes',
        'Assert the one outcome you expect instead of ruling one out',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      ExpressionStatement(node: TSESTree.ExpressionStatement) {
        const chain = links(node.expression);
        const names = chain.map((l) => l.name);
        if (names[0] !== 'expect' && !names.includes('should')) return;
        for (const [first, second, condition] of PAIRS) {
          const i = names.indexOf(first);
          const j = names.indexOf(second);
          if (i < 0 || j < 0 || !condition(chain[j].args)) continue;
          // Adjacent, or with one plain word such as `have` or `be` between.
          if (j - i !== 1 && !(j - i === 2 && !chain[i + 1].args)) continue;
          context.report({
            loc: { start: chain[i].id.loc.start, end: chain[j].id.loc.end },
            messageId: 'indeterminate',
            data: { first, second },
          });
        }
      },
    };
  },
});
