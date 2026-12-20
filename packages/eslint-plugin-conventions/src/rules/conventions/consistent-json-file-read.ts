import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  objectKeyName,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferString' | 'preferBuffer';
type Style = 'string' | 'buffer';
type RuleOptions = [Style?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-json-file-read.md';

const FS_SOURCES = new Set([
  'fs',
  'node:fs',
  'fs/promises',
  'node:fs/promises',
]);
const READ_METHODS = new Set(['readFile', 'readFileSync']);

const isUtf8 = (v: string | null) => v !== null && /^utf-?8$/i.test(v);

/** `{ encoding: X }` as the only property, or the node itself when it is a string. */
function encodingValue(node: TSESTree.Node): TSESTree.Node | null | 'other' {
  if (node.type !== AST_NODE_TYPES.ObjectExpression) return node;
  if (node.properties.length !== 1) return 'other';
  const [p] = node.properties;
  if (
    p.type !== AST_NODE_TYPES.Property ||
    p.kind !== 'init' ||
    objectKeyName(p) !== 'encoding'
  )
    return 'other';
  return p.value;
}

function isBufferEncoding(node: TSESTree.Node): boolean {
  const v = encodingValue(node);
  if (v === 'other' || v === null) return false;
  return (
    (v.type === AST_NODE_TYPES.Identifier && v.name === 'undefined') ||
    (v.type === AST_NODE_TYPES.Literal && v.value === null)
  );
}

function isUtf8Encoding(node: TSESTree.Node): boolean {
  const v = encodingValue(node);
  if (v === 'other' || v === null) return false;
  return isUtf8(staticString(v));
}

export const consistentJsonFileRead = createRule<RuleOptions, MessageIds>({
  name: 'consistent-json-file-read',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Read a JSON file the same way every time before `JSON.parse()`: as a string or as a buffer',
    },
    messages: {
      preferString: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'JSON file read as a buffer',
        description:
          'This file is read without an encoding and then parsed; the repo reads JSON files as strings',
        severity: 'LOW',
        fix: "Pass 'utf8' as the encoding",
        documentationLink: DOCS,
      }),
      preferBuffer: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'JSON file read as a string',
        description:
          '`JSON.parse()` accepts a buffer, so the utf8 encoding argument is redundant here',
        severity: 'LOW',
        fix: 'Remove the encoding argument',
        documentationLink: DOCS,
      }),
    },
    schema: [{ type: 'string', enum: ['string', 'buffer'] }],
  },
  defaultOptions: ['string'],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const style = (): Style => context.options[0] ?? 'string';

    /** Local names of `readFile` / `readFileSync` imported from an fs module. */
    const named = new Set<string>();
    /** Local names bound to the fs module itself (`import fs`, `import * as fs`). */
    const modules = new Set<string>();

    function isReadCall(call: TSESTree.CallExpression): boolean {
      if (
        call.optional ||
        call.arguments.length < 1 ||
        call.arguments.length > 2 ||
        call.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement)
      )
        return false;
      const callee = call.callee;
      if (callee.type === AST_NODE_TYPES.Identifier)
        return named.has(callee.name);
      if (callee.type !== AST_NODE_TYPES.MemberExpression || callee.optional)
        return false;
      const method = propertyName(callee);
      return (
        method !== null &&
        READ_METHODS.has(method) &&
        callee.object.type === AST_NODE_TYPES.Identifier &&
        modules.has(callee.object.name)
      );
    }

    /** The read call an argument stands for: itself, awaited, or a once-used const. */
    function resolve(arg: TSESTree.Node): TSESTree.CallExpression | null {
      let node = arg;
      if (node.type === AST_NODE_TYPES.AwaitExpression) node = node.argument;
      if (node.type === AST_NODE_TYPES.CallExpression) return node;
      if (node.type !== AST_NODE_TYPES.Identifier) return null;
      let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(arg);
      while (scope) {
        const v = scope.set.get(node.name);
        if (v) {
          const [def] = v.defs;
          if (
            v.defs.length !== 1 ||
            v.references.length !== 2 ||
            def.type !== 'Variable' ||
            def.parent.kind !== 'const' ||
            def.node.id.type !== AST_NODE_TYPES.Identifier
          )
            return null;
          let init = def.node.init;
          if (init?.type === AST_NODE_TYPES.AwaitExpression)
            init = init.argument;
          return init?.type === AST_NODE_TYPES.CallExpression ? init : null;
        }
        scope = scope.upper;
      }
      return null;
    }

    return {
      before() {
        named.clear();
        modules.clear();
      },
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        if (!FS_SOURCES.has(node.source.value)) return;
        for (const s of node.specifiers) {
          if (s.type !== AST_NODE_TYPES.ImportSpecifier) {
            modules.add(s.local.name);
            continue;
          }
          const imported =
            s.imported.type === AST_NODE_TYPES.Identifier
              ? s.imported.name
              : s.imported.value;
          if (READ_METHODS.has(imported)) named.add(s.local.name);
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          node.arguments.length !== 1 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          callee.object.name !== 'JSON' ||
          propertyName(callee) !== 'parse'
        )
          return;
        const read = resolve(node.arguments[0]);
        if (!read || !isReadCall(read)) return;
        const { sourceCode } = context;

        if (style() === 'string') {
          if (read.arguments.length === 1) {
            context.report({
              node: read,
              messageId: 'preferString',
              fix: (fixer) => {
                const close = sourceCode.getLastToken(read)!;
                const before = sourceCode.getTokenBefore(close)!;
                return before.value === ','
                  ? fixer.insertTextAfter(before, " 'utf8'")
                  : fixer.insertTextAfter(before, ", 'utf8'");
              },
            });
            return;
          }
          const opts = read.arguments[1];
          if (!isBufferEncoding(opts)) return;
          context.report({
            node: opts,
            messageId: 'preferString',
            fix:
              sourceCode.getCommentsInside(opts).length > 0
                ? null
                : (fixer) => fixer.replaceText(opts, "'utf8'"),
          });
          return;
        }

        if (read.arguments.length !== 2) return;
        const enc = read.arguments[1];
        if (!isUtf8Encoding(enc)) return;
        context.report({
          node: enc,
          messageId: 'preferBuffer',
          fix: (fixer) => {
            const comma = sourceCode.getTokenBefore(enc)!;
            return fixer.removeRange([comma.range[0], enc.range[1]]);
          },
        });
      },
    };
  },
});
