import type { TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'violation';
type RuleOptions = [
  { terms?: Record<string, string>; extendDefaults?: boolean }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/comment-content.md';

/** Keys are lower case; a key from the `terms` option is a plain word. */
const DEFAULT_TERMS: Record<string, string> = {
  api: 'API',
  css: 'CSS',
  html: 'HTML',
  http: 'HTTP',
  json: 'JSON',
  url: 'URL',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  github: 'GitHub',
  graphql: 'GraphQL',
};

const DIRECTIVE = /^\s*(?:eslint|globals?\s|@ts-|prettier-ignore)/;

export const commentContent = createRule<RuleOptions, MessageIds>({
  name: 'comment-content',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Comments spell technical names the way their owners do',
    },
    messages: {
      violation: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Misspelled technical name',
        description: 'A comment says `{{found}}`',
        severity: 'LOW',
        fix: 'Write `{{use}}`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          terms: { type: 'object', additionalProperties: { type: 'string' } },
          extendDefaults: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program() {
        const terms = new Map(
          Object.entries({
            ...((context.options[0]?.extendDefaults ?? true)
              ? DEFAULT_TERMS
              : {}),
            ...context.options[0]?.terms,
          }),
        );
        if (terms.size === 0) return;
        const words = [...terms.keys()].join('|');
        // A whole word of prose: not part of a path, file name, identifier,
        // quoted value, call, or the name a JSDoc tag documents.
        const pattern = new RegExp(
          `(?<![\\w.\\/\\\\@#$\\-'"{<])(?<!@\\w+\\s+(?:\\{[^}]*\\}\\s+)?)(?:${words})(?![\\w\\/\\\\'"(\\-=:}]|\\.\\w|\\s*=)`,
          'gi',
        );
        for (const comment of context.sourceCode.getAllComments()) {
          if (DIRECTIVE.test(comment.value)) continue;
          let fenced = false;
          for (const line of comment.value.split('\n')) {
            if (line.includes('```')) {
              fenced = !fenced;
              continue;
            }
            // Commented-out code keeps its identifiers.
            if (fenced || /[;{}]\s*$|=>/.test(line)) continue;
            const prose = line.replace(/`[^`]*`|\w+:\/\/\S+/g, '_');
            for (const [found] of prose.matchAll(pattern)) {
              const use = terms.get(found.toLowerCase());
              if (use && use !== found)
                context.report({
                  loc: comment.loc,
                  messageId: 'violation',
                  data: { found, use },
                });
            }
          }
        }
      },
    };
  },
});
