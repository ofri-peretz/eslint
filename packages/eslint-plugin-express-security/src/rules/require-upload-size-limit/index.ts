/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-upload-size-limit
 *
 * Detects a file-upload parser (`multer`, `express-fileupload`, `formidable`,
 * `busboy`) created with no cap on the size of one uploaded file.
 *
 * CWE-770: Allocation of Resources Without Limits or Throttling
 * OWASP A05:2021 – Security Misconfiguration
 *
 * ## Detection method: structural-api
 *
 * The parser is proven from the package the file imports, never from the local
 * name. The options argument is read statically: the rule reports only when it
 * can see that the size key is absent. A spread, a computed key or an options
 * variable may carry the cap, so those abstain.
 *
 * | Package              | Cap that satisfies the rule |
 * | -------------------- | --------------------------- |
 * | `multer`             | `limits.fileSize`           |
 * | `express-fileupload` | `limits.fileSize`           |
 * | `busboy`             | `limits.fileSize`           |
 * | `formidable`         | `maxFileSize`               |
 *
 * @see https://cwe.mitre.org/data/definitions/770.html
 * @see https://github.com/expressjs/multer#limits
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
} from '@interlace/eslint-devkit';
import {
  isPackageCallee,
  packageBindings,
  type PackageBindings,
} from '../../utils/import-bindings';

type MessageIds = 'missingUploadLimit';
type RuleOptions = [];

interface Uploader {
  readonly pkg: string;
  /** Named exports that construct a parser besides the module itself. */
  readonly exports: readonly string[];
  /** The option path that holds the per-file size cap. */
  readonly cap: readonly string[];
}

const UPLOADERS: readonly Uploader[] = [
  { pkg: 'multer', exports: [], cap: ['limits', 'fileSize'] },
  { pkg: 'express-fileupload', exports: [], cap: ['limits', 'fileSize'] },
  { pkg: 'busboy', exports: [], cap: ['limits', 'fileSize'] },
  {
    pkg: 'formidable',
    exports: ['formidable', 'IncomingForm', 'Formidable'],
    cap: ['maxFileSize'],
  },
];

/**
 * Can the options object be proven to leave `path` unset?
 *
 * `true` for no options, or an object whose keys are all readable and none is
 * the first path segment, or whose segment holds an object that proves the
 * same one level down. Anything the rule cannot read abstains as `false`.
 */
function leavesUnset(
  options: TSESTree.Node | undefined,
  path: readonly string[],
): boolean {
  if (options === undefined) return true;
  if (options.type !== AST_NODE_TYPES.ObjectExpression) return false;
  let unreadable = false;
  for (const prop of options.properties) {
    if (prop.type !== AST_NODE_TYPES.Property) {
      unreadable = true;
      continue;
    }
    const key = objectKeyName(prop);
    if (key === null) {
      unreadable = true;
      continue;
    }
    if (key !== path[0]) continue;
    if (path.length === 1) return false;
    return leavesUnset(prop.value, path.slice(1));
  }
  return !unreadable;
}

export const requireUploadSizeLimit = createRule<RuleOptions, MessageIds>({
  name: 'require-upload-size-limit',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-express-security/docs/rules/require-upload-size-limit.md',
      description:
        'Require a per-file size cap on multer, express-fileupload, formidable and busboy upload parsers',
      cwe: 'CWE-770',
      cvss: 5.3,
      confidence: 'high',
    },
    messages: {
      missingUploadLimit: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Upload Parser Without A File Size Cap (CWE-770)',
        cwe: 'CWE-770',
        cvss: 5.3,
        description:
          'This upload parser sets no per-file size cap, so one request can stream a file as large as the disk or memory allows. A handful of concurrent uploads is enough to exhaust either.',
        severity: 'MEDIUM',
        fix: 'Set the cap: {{cap}}. Pick the largest file you accept.',
        documentationLink: 'https://github.com/expressjs/multer#limits',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let bound: { uploader: Uploader; bindings: PackageBindings }[];

    function check(node: TSESTree.CallExpression | TSESTree.NewExpression) {
      for (const { uploader, bindings } of bound) {
        const isParser =
          isPackageCallee(node.callee, bindings) ||
          uploader.exports.some((name) =>
            isPackageCallee(node.callee, bindings, name),
          );
        if (!isParser) continue;
        // busboy takes (options); the others take (options) too. The options
        // object is always the first argument.
        if (!leavesUnset(node.arguments[0], uploader.cap)) return;
        context.report({
          node,
          messageId: 'missingUploadLimit',
          data: {
            cap:
              uploader.cap.length === 1
                ? `${uploader.cap[0]}: 10 * 1024 * 1024`
                : `${uploader.cap[0]}: { ${uploader.cap[1]}: 10 * 1024 * 1024 }`,
          },
        });
        return;
      }
    }

    return {
      before() {
        const program = context.sourceCode.ast;
        bound = UPLOADERS.map((uploader) => ({
          uploader,
          bindings: packageBindings(program, [uploader.pkg]),
        })).filter(
          ({ bindings }) => bindings.modules.size + bindings.named.size > 0,
        );
        // No upload package in the file: register no visitors.
        return bound.length > 0;
      },
      CallExpression: check,
      NewExpression: check,
    };
  },
});
