/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-path-resolved-command
 * CWE-426: Untrusted Search Path
 *
 * A `child_process` call whose literal command is a bare program name. The
 * operating system resolves it by walking `PATH`, so whoever controls a
 * directory earlier on `PATH` decides which program runs.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

import { resolveConstantString } from '../../utils/const-value';
import { exportName } from '../../utils/node-call';

type MessageIds = 'pathResolvedCommand';

type RuleOptions = [];

/**
 * Take a file and an argument vector: the first argument is the program.
 *
 * @protocol-constant export names of `node:child_process`, a closed Node API list and not a vocabulary of English words.
 */
const PROGRAM_FUNCTIONS: ReadonlySet<string> = new Set([
  'spawn',
  'spawnSync',
  'execFile',
  'execFileSync',
]);

/** Take a shell command line: the first word of it is the program. */
const SHELL_FUNCTIONS: ReadonlySet<string> = new Set(['exec', 'execSync']);

/** A plain program word: no quoting, expansion, assignment or path syntax. */
const PROGRAM_WORD = /^[\w.+-]+$/;

/**
 * The bare program name a command string starts with, or null.
 *
 * `complete` is false for a template with interpolations: the first word is
 * only known to END inside the static text when whitespace follows it.
 */
function bareProgram(
  text: string,
  shellLine: boolean,
  complete: boolean,
): string | null {
  if (!shellLine) {
    return text !== '' && !/[\\/]/.test(text) ? text : null;
  }
  const match = /^\s*(\S+)(\s|$)/.exec(text);
  if (match === null || (!complete && match[2] === '')) return null;
  return PROGRAM_WORD.test(match[1]) ? match[1] : null;
}

export const noPathResolvedCommand = createRule<RuleOptions, MessageIds>({
  name: 'no-path-resolved-command',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-path-resolved-command.md',
      description:
        'Disallow child_process commands that name a bare program, which PATH lookup resolves',
      cwe: 'CWE-426',
      cvss: 7.8,
    },
    messages: {
      pathResolvedCommand: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Command resolved through PATH',
        cwe: 'CWE-426',
        cvss: 7.8,
        description:
          '"{{command}}" has no directory, so the operating system picks the program by walking PATH. A writable directory earlier on PATH puts an attacker\'s binary in its place, and it runs with this process\'s privileges.',
        severity: 'HIGH',
        fix: 'Spawn an absolute path (a constant, or one resolved at startup and checked), or pass an env with a fixed PATH',
        documentationLink: 'https://cwe.mitre.org/data/definitions/426.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const name = exportName(
          node.callee,
          context.sourceCode.getScope(node),
          'child_process',
        );
        if (name === null) return;
        const shellLine = SHELL_FUNCTIONS.has(name);
        if (!shellLine && !PROGRAM_FUNCTIONS.has(name)) return;

        const argument = node.arguments[0];
        if (argument === undefined) return;
        const resolved = resolveConstantString(context.sourceCode, argument);
        let command: string | null = null;
        if (resolved !== null) {
          command = bareProgram(resolved.value, shellLine, true);
        } else if (
          shellLine &&
          argument.type === AST_NODE_TYPES.TemplateLiteral
        ) {
          command = bareProgram(argument.quasis[0].value.raw, true, false);
        }
        if (command === null) return;
        context.report({
          node: argument,
          messageId: 'pathResolvedCommand',
          data: { command },
        });
      },
    };
  },
});
