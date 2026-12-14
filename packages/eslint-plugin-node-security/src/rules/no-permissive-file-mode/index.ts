/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-permissive-file-mode
 * CWE-732: Incorrect Permission Assignment for Critical Resource
 *
 * A literal `mode` handed to an `fs` call that makes the file or directory
 * writable by its group or by everyone. The bit test is `mode & 0o022`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

import { resolveConstant } from '../../utils/const-value';
import { fsFunctionName, objectArgument } from '../../utils/node-call';
import { finalOptionProperty } from '../../utils/final-option-property';

type MessageIds = 'permissiveMode';

type RuleOptions = [];

/** Group-write (`0o020`) and other-write (`0o002`). */
const WRITABLE_BEYOND_OWNER = 0o022;

/**
 * Where an `fs` function takes its mode: the argument index, and whether that
 * argument IS the mode, holds it under `mode`, or can be either.
 */
const MODE_ARGUMENT: Readonly<
  Record<string, { index: number; form: 'mode' | 'options' | 'either' }>
> = {
  chmod: { index: 1, form: 'mode' },
  chmodSync: { index: 1, form: 'mode' },
  fchmod: { index: 1, form: 'mode' },
  fchmodSync: { index: 1, form: 'mode' },
  lchmod: { index: 1, form: 'mode' },
  lchmodSync: { index: 1, form: 'mode' },
  mkdir: { index: 1, form: 'either' },
  mkdirSync: { index: 1, form: 'either' },
  open: { index: 2, form: 'mode' },
  openSync: { index: 2, form: 'mode' },
  writeFile: { index: 2, form: 'options' },
  writeFileSync: { index: 2, form: 'options' },
  appendFile: { index: 2, form: 'options' },
  appendFileSync: { index: 2, form: 'options' },
  createWriteStream: { index: 1, form: 'options' },
};

/** The numeric mode a literal states: `0o777`, `511` or the string `'777'`. */
function modeValue(value: string | number): number | null {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 ? value : null;
  }
  return /^[0-7]+$/.test(value) ? parseInt(value, 8) : null;
}

export const noPermissiveFileMode = createRule<RuleOptions, MessageIds>({
  name: 'no-permissive-file-mode',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-permissive-file-mode.md',
      description:
        'Disallow a literal fs mode that makes a file or directory writable by its group or by everyone',
      cwe: 'CWE-732',
      cvss: 7.8,
    },
    messages: {
      permissiveMode: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Permissive file mode',
        cwe: 'CWE-732',
        cvss: 7.8,
        description:
          'Mode {{mode}} makes the file writable by {{who}}. Any local account in that class can replace or tamper with it, and what the process later reads or runs from it is then theirs.',
        severity: 'HIGH',
        fix: 'Use 0o600 for a private file, 0o700 for a private directory, or 0o644 and 0o755 when others only need to read or enter',
        documentationLink: 'https://cwe.mitre.org/data/definitions/732.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(node: TSESTree.Node | undefined): void {
      if (node === undefined) return;
      const resolved = resolveConstant(context.sourceCode, node);
      if (resolved === null) return;
      const mode = modeValue(resolved.value);
      if (mode === null || (mode & WRITABLE_BEYOND_OWNER) === 0) return;
      context.report({
        node,
        messageId: 'permissiveMode',
        data: {
          mode: `0o${mode.toString(8)}`,
          who: (mode & 0o002) !== 0 ? 'every local user' : 'its whole group',
        },
      });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const name = fsFunctionName(
          node.callee,
          context.sourceCode.getScope(node),
        );
        const where = name === null ? undefined : MODE_ARGUMENT[name];
        if (where === undefined) return;
        const argument = node.arguments[where.index];
        if (argument === undefined) return;
        const options =
          where.form === 'mode'
            ? null
            : objectArgument(context.sourceCode, argument);
        if (options !== null) {
          check(finalOptionProperty(options, 'mode')?.value);
        } else if (where.form !== 'options') {
          check(argument);
        }
      },
    };
  },
});
