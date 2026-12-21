import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'parens' | 'noParens' | 'braces' | 'noBraces';
type RuleOptions = [
  { requireParameterParentheses?: boolean; requireBodyBraces?: boolean }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/arrow-function-convention.md';

const msg = (issueName: string, fix: string) =>
  formatLLMMessage({
    icon: MessageIcons.INFO,
    issueName,
    description: issueName,
    severity: 'LOW',
    fix,
    documentationLink: DOCS,
  });

export const arrowFunctionConvention = createRule<RuleOptions, MessageIds>({
  name: 'arrow-function-convention',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Arrow functions use parentheses and braces consistently, as configured',
    },
    messages: {
      parens: msg('Arrow parameter is missing parentheses', 'Wrap it in ( )'),
      noParens: msg('Arrow parameter has needless parentheses', 'Remove ( )'),
      braces: msg('Arrow body is missing braces', 'Use { return … }'),
      noBraces: msg('Arrow body has needless braces', 'Use an expression body'),
    },
    schema: [
      {
        type: 'object',
        properties: {
          requireParameterParentheses: { type: 'boolean' },
          requireBodyBraces: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let wantParens = false;
    let wantBraces = false;
    return {
      before() {
        const o = context.options[0];
        wantParens = o?.requireParameterParentheses ?? false;
        wantBraces = o?.requireBodyBraces ?? false;
      },
      ArrowFunctionExpression(n: TSESTree.ArrowFunctionExpression) {
        const [p] = n.params;
        // Parentheses are optional only for one plain, untyped parameter.
        if (
          n.params.length === 1 &&
          p.type === 'Identifier' &&
          !p.typeAnnotation &&
          !p.optional &&
          !n.returnType &&
          !n.typeParameters
        ) {
          const first = context.sourceCode.getFirstToken(n, n.async ? 1 : 0);
          const has = first?.value === '(';
          if (has && !wantParens)
            context.report({ node: p, messageId: 'noParens' });
          else if (!has && wantParens)
            context.report({ node: p, messageId: 'parens' });
        }
        if (n.body.type === 'BlockStatement') {
          const [only] = n.body.body;
          if (
            !wantBraces &&
            n.body.body.length === 1 &&
            only.type === 'ReturnStatement' &&
            only.argument
          )
            context.report({ node: n.body, messageId: 'noBraces' });
        } else if (wantBraces)
          context.report({ node: n.body, messageId: 'braces' });
      },
    };
  },
});
