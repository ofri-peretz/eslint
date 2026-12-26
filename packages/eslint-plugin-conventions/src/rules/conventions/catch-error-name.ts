import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'violation';
type RuleOptions = [{ name?: string; ignore?: string[] }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/catch-error-name.md';

const NONE: ReadonlySet<string> = new Set();
// Schema libraries have a `.catch()` too, and it is handed a context object.
const SCHEMA_CONTEXT: ReadonlySet<string> = new Set(['ctx', 'context']);

export const catchErrorName = createRule<RuleOptions, MessageIds>({
  name: 'catch-error-name',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Caught errors and rejection handlers use one parameter name',
    },
    messages: {
      violation: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Inconsistent error name',
        description: 'The caught error is called `{{found}}`',
        severity: 'LOW',
        fix: 'Rename it to `{{name}}`, or end the name with it',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          name: { type: 'string', minLength: 1 },
          ignore: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      param: TSESTree.Node | undefined,
      owner: TSESTree.Node,
      exempt: ReadonlySet<string>,
    ) => {
      if (param?.type !== 'Identifier' || exempt.has(param.name)) return;
      const expected = context.options[0]?.name ?? 'error';
      // `error2` and `error_` avoid shadowing; `readError` says which error.
      const bare = param.name.replace(/[\d_]+$/, '');
      const suffix = expected[0].toUpperCase() + expected.slice(1);
      if (bare === expected || bare.endsWith(suffix)) return;
      if (bare.endsWith(`_${expected}`) || bare === `_${expected}`) return;
      const ignore = context.options[0]?.ignore ?? [];
      if (ignore.some((p) => new RegExp(p, 'u').test(param.name))) return;
      const unused = context.sourceCode
        .getDeclaredVariables(owner)
        .some((v) => v.name === param.name && v.references.length === 0);
      if (unused && param.name.startsWith('_')) return;
      context.report({
        node: param,
        messageId: 'violation',
        data: { found: param.name, name: expected },
      });
    };
    return {
      CatchClause(node: TSESTree.CatchClause) {
        check(node.param ?? undefined, node, NONE);
      },
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (callee.type !== 'MemberExpression') return;
        const method = keyName(callee.computed, callee.property);
        const handler =
          method === 'catch' && node.arguments.length === 1
            ? node.arguments[0]
            : method === 'then' && node.arguments.length === 2
              ? node.arguments[1]
              : undefined;
        if (
          handler?.type === 'ArrowFunctionExpression' ||
          handler?.type === 'FunctionExpression'
        )
          check(handler.params[0], handler, SCHEMA_CONTEXT);
      },
    };
  },
});
