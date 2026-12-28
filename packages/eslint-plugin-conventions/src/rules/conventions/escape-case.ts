import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'escapeCase';
type RuleOptions = [('uppercase' | 'lowercase')?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/escape-case.md';

// An escape is a backslash run of odd length followed by one of these.
const ESCAPE =
  /(?<=(?:^|[^\\])(?:\\\\)*\\)(?:x[\dA-Fa-f]{2}|u[\dA-Fa-f]{4}|u\{[\dA-Fa-f]+\}|c[A-Za-z])/g;

export const escapeCase = createRule<RuleOptions, MessageIds>({
  name: 'escape-case',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description: 'Hex digits in escape sequences use one case',
    },
    messages: {
      escapeCase: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Escape sequence in the wrong case',
        description: 'Escape sequence in the wrong case',
        severity: 'LOW',
        fix: 'Write the escape value in {{style}}',
        documentationLink: DOCS,
      }),
    },
    schema: [{ type: 'string', enum: ['uppercase', 'lowercase'] }],
  },
  defaultOptions: ['uppercase'],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      node: TSESTree.Node,
      raw: string,
      start: number,
      skip: (escape: string) => boolean,
    ) => {
      const style = context.options[0] ?? 'uppercase';
      const fixed = raw.replace(ESCAPE, (escape) => {
        if (skip(escape)) return escape;
        const digits = escape.slice(1);
        return (
          escape.charAt(0) +
          (style === 'lowercase' ? digits.toLowerCase() : digits.toUpperCase())
        );
      });
      if (fixed === raw) return;
      context.report({
        node,
        messageId: 'escapeCase',
        data: { style },
        fix: (fixer) =>
          fixer.replaceTextRange([start, start + raw.length], fixed),
      });
    };

    return {
      Literal(node: TSESTree.Literal) {
        // A JSX attribute string does not process escapes.
        if (node.parent.type === 'JSXAttribute') return;
        if ('regex' in node) {
          // Without `u` or `v`, `\\u{…}` is the letter u and braces, not an escape.
          const unicode = /[uv]/.test(node.regex.flags);
          check(node, node.raw, node.range[0], (escape) =>
            escape.startsWith('u{') ? !unicode : false,
          );
        } else if (typeof node.value === 'string') {
          // `\\c` is a control escape only inside a regular expression.
          check(node, node.raw, node.range[0], (escape) =>
            escape.startsWith('c'),
          );
        }
      },
      TemplateElement(node: TSESTree.TemplateElement) {
        const template = node.parent as TSESTree.TemplateLiteral;
        if (template.parent.type === 'TaggedTemplateExpression') return;
        check(node, node.value.raw, node.range[0] + 1, (escape) =>
          escape.startsWith('c'),
        );
      },
    };
  },
});
