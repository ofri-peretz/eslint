/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-hardcoded-tmp-path
 * CWE-377: Insecure Temporary File / CWE-379: Creation in Dir with Insecure Permissions
 *
 * An `fs` call that creates, opens or writes a path under a shared,
 * world-writable directory spelled out as a literal (`/tmp`, `/var/tmp`,
 * `/dev/shm`).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

import { resolveConstantString } from '../../utils/const-value';
import { fsFunctionName } from '../../utils/node-call';

type MessageIds = 'hardcodedTmpPath';

type RuleOptions = [];

/**
 * `fs` functions whose first argument is a path they create or write.
 *
 * @protocol-constant export names of `node:fs`, a closed Node API list and not a vocabulary of English words.
 */
const CREATING_FUNCTIONS: ReadonlySet<string> = new Set([
  'writeFile',
  'writeFileSync',
  'appendFile',
  'appendFileSync',
  'createWriteStream',
  'open',
  'openSync',
  'mkdir',
  'mkdirSync',
]);

/** The shared directories, matched on a path-segment boundary. */
const SHARED_DIRECTORY = /^(?:\/tmp|\/var\/tmp|\/dev\/shm)(?:\/|$)/;

export const noHardcodedTmpPath = createRule<RuleOptions, MessageIds>({
  name: 'no-hardcoded-tmp-path',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-hardcoded-tmp-path.md',
      description:
        'Disallow fs calls that create a file or directory at a literal path under /tmp, /var/tmp or /dev/shm',
      cwe: 'CWE-377',
      cvss: 7.1,
    },
    messages: {
      hardcodedTmpPath: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Hardcoded shared temp path',
        cwe: 'CWE-377',
        cvss: 7.1,
        description:
          '"{{path}}" is a fixed name in a directory every local user can write. An attacker who creates or symlinks that name first controls what this process opens, or reads what it writes.',
        severity: 'HIGH',
        fix: 'const dir = fs.mkdtempSync(path.join(os.tmpdir(), "app-")) and create the file inside it',
        documentationLink: 'https://cwe.mitre.org/data/definitions/377.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const name = fsFunctionName(
          node.callee,
          context.sourceCode.getScope(node),
        );
        if (name === null || !CREATING_FUNCTIONS.has(name)) return;
        const argument = node.arguments[0];
        if (argument === undefined) return;
        const path = resolveConstantString(context.sourceCode, argument);
        if (path === null || !SHARED_DIRECTORY.test(path.value)) return;
        context.report({
          node: argument,
          messageId: 'hardcodedTmpPath',
          data: { path: path.value },
        });
      },
    };
  },
});
