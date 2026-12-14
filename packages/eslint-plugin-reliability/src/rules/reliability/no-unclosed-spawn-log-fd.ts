/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unclosed-spawn-log-fd
 * `const fd = fs.openSync(log, 'a')` handed to a child in `stdio` gives the
 * child its own copy of the descriptor; the parent's copy stays open until the
 * parent exits (CWE-775). Reported when the parent never closes it and the fd
 * never leaves the declaring scope.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  resolveModuleBinding,
} from '@interlace/eslint-devkit';

type MessageIds = 'unclosedSpawnFd';
type RuleOptions = [];

/** `callee` is `<module>.<one of names>`, however it was imported or required. */
function calls(
  callee: TSESTree.Node,
  module: string,
  names: readonly string[],
  scope: TSESLint.Scope.Scope,
): boolean {
  const b = resolveModuleBinding(callee, scope);
  return (
    b !== undefined &&
    b.module === module &&
    b.path.length === 1 &&
    names.includes(b.path[0])
  );
}

export const noUnclosedSpawnLogFd = createRule<RuleOptions, MessageIds>({
  name: 'no-unclosed-spawn-log-fd',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-unclosed-spawn-log-fd.md',
      description:
        'Disallow leaving open in the parent an fd opened for a child process stdio',
    },
    messages: {
      unclosedSpawnFd: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Spawn log fd never closed',
        cwe: 'CWE-775',
        description:
          '`{{name}}` is handed to a child in `stdio` and never closed here; the child has its own copy, the parent leaks this one',
        severity: 'LOW',
        fix: 'Call `closeSync({{name}})` once the child is spawned, or in a `finally`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-unclosed-spawn-log-fd.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The ref sits directly in `stdio: [...]` of a child_process spawn call. */
    const isSpawnStdio = (id: TSESTree.Node): boolean => {
      const arr = id.parent;
      if (arr?.type !== AST_NODE_TYPES.ArrayExpression) return false;
      const prop = arr.parent;
      if (
        prop?.type !== AST_NODE_TYPES.Property ||
        prop.value !== arr ||
        objectKeyName(prop) !== 'stdio'
      )
        return false;
      const opts = prop.parent;
      const call = opts?.parent;
      return (
        call?.type === AST_NODE_TYPES.CallExpression &&
        call.arguments.includes(opts as TSESTree.ObjectExpression) &&
        calls(
          call.callee,
          'child_process',
          ['spawn', 'spawnSync', 'fork'],
          context.sourceCode.getScope(call),
        )
      );
    };

    /** A read that can neither close the fd nor hand it to code that might. */
    const isInert = (id: TSESTree.Node): boolean => {
      const p = id.parent!;
      if (
        p.type === AST_NODE_TYPES.BinaryExpression ||
        p.type === AST_NODE_TYPES.UnaryExpression
      )
        return true;
      return (
        (p.type === AST_NODE_TYPES.IfStatement ||
          p.type === AST_NODE_TYPES.ConditionalExpression) &&
        p.test === id
      );
    };

    return {
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (
          node.id.type !== AST_NODE_TYPES.Identifier ||
          node.init?.type !== AST_NODE_TYPES.CallExpression
        )
          return;
        if (
          !calls(
            node.init.callee,
            'fs',
            ['openSync'],
            context.sourceCode.getScope(node),
          )
        )
          return;
        const [variable] = context.sourceCode.getDeclaredVariables(node);
        if (variable.defs.length !== 1) return;
        // `export const fd`: another module may close it.
        if (node.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration)
          return;
        let handed = false;
        for (const ref of variable.references) {
          if (ref.init) continue;
          if (ref.isWrite()) return;
          // ponytail: any other use (an argument, a return, a property) may
          // close it — silent. Precision over recall, per the intent.
          if (isSpawnStdio(ref.identifier)) handed = true;
          else if (!isInert(ref.identifier)) return;
        }
        if (!handed) return;
        context.report({
          node: node.id,
          messageId: 'unclosedSpawnFd',
          data: { name: node.id.name },
        });
      },
    };
  },
});
