/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-zip-slip
 * Detects zip slip/archive extraction vulnerabilities (CWE-22)
 *
 * Zip slip vulnerabilities occur when extracting archives without properly
 * validating file paths, allowing attackers to write files outside the
 * intended extraction directory using path traversal sequences like "../".
 *
 * False Positive Reduction:
 * This rule uses security utilities to reduce false positives by detecting:
 * - Safe archive extraction patterns
 * - Path validation functions
 * - JSDoc annotations (@safe, @validated)
 * - Trusted extraction libraries
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  staticString,
  namesOneOf,
  propertyName,
  resolveModuleBinding,
  objectKeyName,
} from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import { constInitializerOf } from '../../utils/const-value';
/**
 * Six more used to sit here: `zipSlipVulnerability`, `validateArchivePaths`,
 * `sanitizeArchiveNames`, `strategyPathValidation`, `strategySafeLibraries` and
 * `strategySandboxing`. Every `context.report` in this file names one of the
 * four below, so none of the six had a report path — and none was lost, either:
 * `zipSlipVulnerability` interpolated `{{severity}}` and `{{safeAlternative}}`,
 * placeholders no call site in this rule has ever supplied, so emitting it
 * would have rendered the literal braces. The remediation text they carried is
 * already in the `fix:` line of the four messages that do fire.
 */
type MessageIds =
  | 'unsafeArchiveExtraction'
  | 'pathTraversalInArchive'
  | 'unvalidatedArchivePath'
  | 'dangerousArchiveDestination';

export interface Options {
  /** Archive extraction functions to check */
  archiveFunctions?: string[];

  /**
   * Module specifiers that mean this file works with archives.
   * Default: see DEFAULT_ARCHIVE_MODULES.
   */
  archiveModules?: string[];

  /**
   * Report entry-name and traversal shapes in files that never touch an
   * archive. Default: `false`.
   *
   * `true` restores the pre-inversion behaviour. Measured on an 8-repo corpus
   * that produced 8 findings, none of which involved an archive at all.
   */
  reportWithoutArchiveContext?: boolean;

  /**
   * The property an archive entry exposes its path on.
   *
   * Every archive library spells this differently — `entryName` is adm-zip,
   * `fileName` is yauzl, `path` is unzipper and tar. The set of libraries a
   * project uses is already configurable here via `archiveModules`, so the set
   * of field names has to be too: hard-coding seven guesses and calling it
   * complete was an assertion about somebody else's dependency list.
   *
   * REPLACES the default rather than adding to it. Default:
   * `DEFAULT_ARCHIVE_ENTRY_FIELDS`.
   */
  archiveEntryFields?: string[];

  /** Functions that safely validate archive paths */
  pathValidationFunctions?: string[];

  /** Safe archive extraction libraries */
  safeLibraries?: string[];
}

type RuleOptions = [Options?];

/**
 * Modules whose presence means this file actually handles archives.
 *
 * Zip slip needs an ARCHIVE: an attacker-authored entry name, joined to a
 * destination, and written out. Without one there is no attacker-authored
 * name, and the two name-shaped handlers below degenerate into "this file
 * mentions `entry.name`" and "this string contains `../`" — which is precisely
 * what they produced on the corpus. All 8 findings were archive-free:
 *
 *   - `Shopify/cli` `packages/cli/bin/bundle.js:28` —
 *     `glob.sync('../../node_modules/.pnpm/**\/yoga.wasm')[0]`, a literal
 *     containing `../` in a variable whose name contains `file`.
 *   - `okta/okta-auth-js` `samples/gulpfile.js:37` —
 *     `const OKTA_ENV_SCRIPT_PATH = '../env/index.js'`, likewise.
 *   - `Shopify/cli` `packages/e2e/setup/app.ts:75,78` —
 *     `path.join(parentDir, entry.name)` where `entry` is an `fs.readdirSync`
 *     Dirent, a name the local filesystem authored.
 *
 * A hardcoded `'../env/index.js'` is never zip slip; it is a relative import
 * path the author wrote. Requiring an archive in the file is what separates
 * the mechanism from its silhouette.
 */
/**
 * Extraction verbs that also mean something else in plain English.
 *
 * @protocol-constant The subset of `archiveFunctions` whose names are ordinary
 * English verbs rather than archive APIs. `extractAllTo` and `extractArchive`
 * name one thing and match on sight; `extract`, `extractAll`, `unzip` and
 * `untar` do not. A collection extracts a field, an OpenTelemetry propagator
 * extracts a trace context, a parser extracts a match — 25 findings across
 * passbolt/passbolt_styleguide and nioc/node-red-contrib-opentelemetry were
 * exactly those. This is a fact about English, not a tunable vocabulary:
 * letting a consumer shorten it would restore the false positives, and
 * `archiveFunctions` is already the option for adding a real extractor.
 */
const AMBIGUOUS_EXTRACTORS: ReadonlySet<string> = new Set([
  'extract',
  'extractAll',
  'unzip',
  'untar',
]);

/**
 * The property an archive entry carries its path on, per library.
 *
 *   entryName   adm-zip
 *   fileName    yauzl
 *   path        unzipper, tar
 *   name        tar-stream, archiver
 *
 * Named rather than inlined so a reader can see what is being assumed, and
 * `archiveEntryFields` can replace it wholesale for a library nobody here has
 * heard of.
 */
/**
 * @vocabulary Each name is the property a published archive library exposes an
 * entry's path on. Every entry cites its library, because a name we cannot
 * attribute is a guess, and a guess in a DEFAULT is an assertion about
 * somebody else's dependency list.
 *
 * `relativePath` and `pathname` were in this list until 2026-08-30 with no
 * library behind either, and no test exercised them —
 * `lint:detection-list-coverage` is what surfaced that. `pathname` is a URL
 * property, not an archive one. A consumer whose library really does spell it
 * that way sets `archiveEntryFields`.
 */
const DEFAULT_ARCHIVE_ENTRY_FIELDS = [
  'name', // node-stream-zip
  'path', // unzipper, tar, decompress
  'fileName', // yauzl
  'entryName', // adm-zip
  'filename', // unzip-stream
] as const;

const DEFAULT_ARCHIVE_MODULES = [
  'adm-zip',
  'unzipper',
  'yauzl',
  'yazl',
  'tar',
  'tar-fs',
  'tar-stream',
  'extract-zip',
  'node-stream-zip',
  'jszip',
  'archiver',
  'decompress',
  'unzip-stream',
  'zip-stream',
  'gunzip-maybe',
  '7zip-min',
  'node-7z',
];

/**
 * Global constructors and functions whose argument becomes message text.
 * Read only when the name is the unshadowed global.
 *
 * @protocol-constant The error constructors the ECMAScript specification
 * defines. The list is closed by the language, not chosen by a project, and a
 * project's own error class is a local binding that is judged by its body.
 */
const TEXT_SINKS: ReadonlySet<string> = new Set([
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'ReferenceError',
  'EvalError',
  'URIError',
  'AggregateError',
]);

/**
 * @protocol-constant The two names node-tar exports its extraction under,
 * `extract` and its alias `x`, as documented by node-tar itself.
 */
const NODE_TAR_EXTRACT: ReadonlySet<string> = new Set(['extract', 'x']);

/**
 * @protocol-constant The `fs` and `fs/promises` functions that only READ the
 * path they are given, as Node documents them. Reading a joined path writes
 * nothing, so it is not an extraction.
 */
const FS_READERS: ReadonlySet<string> = new Set([
  'readFile',
  'readFileSync',
  'createReadStream',
]);

/** Extractor methods whose FIRST argument is the destination directory. */
const DESTINATION_FIRST: ReadonlySet<string> = new Set([
  'extractAllTo',
  'unzip',
]);

/**
 * Does this path text climb out of its directory?
 *
 * A `..` SEGMENT — bounded by the start or end of the text, `/`, or the Windows
 * `\\` on both sides. `..` inside a segment (`v1..2/`, `./out/..cache/`,
 * `notes../`) is part of a file or directory name and climbs nowhere. A bare
 * `'..'` is the parent directory, exactly as `'../'` is.
 */
const PARENT_SEGMENT = /(?:^|[/\\])\.\.(?:[/\\]|$)/;
const containsPathTraversal = (pathText: string): boolean =>
  PARENT_SEGMENT.test(pathText);

/**
 * Check if destination is dangerous (sensitive system directories)
 * Note: /tmp is NOT dangerous - it's the standard safe temp location
 */
const isDangerousDestination = (destText: string): boolean => {
  // /tmp is SAFE - it's the standard temp location
  if (
    destText.startsWith('/tmp') ||
    destText.includes('os.tmpdir') ||
    destText.includes('TMPDIR')
  ) {
    return false;
  }

  return (
    destText.includes('/var') ||
    destText.includes('/usr') ||
    destText.includes('/etc') ||
    destText.includes('/root') ||
    destText.includes('/home') ||
    destText.includes('C:\\Windows') ||
    destText.includes('C:\\Program Files') ||
    destText.includes('C:\\Users')
  );
};

export const noZipSlip = createRule<RuleOptions, MessageIds>({
  name: 'no-zip-slip',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-zip-slip.md',
      description: 'Detects zip slip/archive extraction vulnerabilities',
      cwe: 'CWE-22',
    },
    messages: {
      unsafeArchiveExtraction: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unsafe Archive Extraction',
        cwe: 'CWE-22',
        description: 'Archive extraction without path validation',
        severity: 'HIGH',
        fix: 'Use safe extraction libraries or validate all paths',
        documentationLink: 'https://snyk.io/research/zip-slip-vulnerability',
      }),
      pathTraversalInArchive: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Path Traversal in Archive',
        cwe: 'CWE-22',
        description: 'Archive contains path traversal sequences',
        severity: 'CRITICAL',
        fix: 'Reject archives with path traversal or sanitize paths',
        documentationLink: 'https://cwe.mitre.org/data/definitions/22.html',
      }),
      unvalidatedArchivePath: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unvalidated Archive Path',
        cwe: 'CWE-22',
        description: 'Archive entry path used without validation',
        severity: 'HIGH',
        fix: 'Validate paths before extraction',
        documentationLink: 'https://snyk.io/research/zip-slip-vulnerability',
      }),
      dangerousArchiveDestination: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Dangerous Archive Destination',
        cwe: 'CWE-22',
        description: 'Archive extracted to sensitive location',
        severity: 'MEDIUM',
        fix: 'Extract to safe temporary directory',
        documentationLink: 'https://cwe.mitre.org/data/definitions/22.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          archiveFunctions: {
            type: 'array',
            items: { type: 'string' },
            default: [
              'extract',
              'extractAll',
              'extractAllTo',
              'unzip',
              'untar',
              'extractArchive',
            ],
          },
          pathValidationFunctions: {
            type: 'array',
            items: { type: 'string' },
            default: ['validatePath', 'sanitizePath', 'checkPath', 'safePath'],
          },
          safeLibraries: {
            type: 'array',
            items: { type: 'string' },
            default: [
              'yauzl',
              'safe-archive-extract',
              'tar-stream',
              'unzipper',
            ],
          },
          archiveEntryFields: {
            type: 'array',
            items: { type: 'string' },
            default: [...DEFAULT_ARCHIVE_ENTRY_FIELDS],
            description:
              'Property names an archive entry exposes its path on. Replaces the default.',
          },
          archiveModules: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_ARCHIVE_MODULES,
            description:
              'Module specifiers that mean this file works with archives',
          },
          reportWithoutArchiveContext: {
            type: 'boolean',
            default: false,
            description:
              'Report entry-name and traversal shapes in files with no archive. Restores the pre-inversion behaviour.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      archiveFunctions: [
        'extract',
        'extractAll',
        'extractAllTo',
        'unzip',
        'untar',
        'extractArchive',
      ],
      pathValidationFunctions: [
        'validatePath',
        'sanitizePath',
        'checkPath',
        'safePath',
      ],
      safeLibraries: [
        'yauzl',
        'safe-archive-extract',
        'tar-stream',
        'unzipper',
      ],
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let archiveEntryFields: Set<string>;
    let archiveFunctions: string[];
    let pathValidationFunctions: string[];
    let safeLibraries: string[];
    let archiveModules: string[];
    let reportWithoutArchiveContext: boolean;
    let filename: string;
    let archiveModuleSet: Set<string>;
    let hasArchiveContext: boolean;
    /**
     * Names that only appear when archives are in play: `new AdmZip(file)`,
     * `zipfile.readEntry()`, `tarStream.extract()`.
     *
     * A name heuristic, deliberately — but it gates CONTEXT, never a finding.
     * The report still requires the entry-name or traversal evidence below; all
     * this decides is whether that evidence is about an archive. Checked
     * against the two corpus files that produced `unvalidatedArchivePath`
     * (`Shopify/cli` `packages/e2e/setup/app.ts` and
     * `bin/bundling/esbuild-plugin-dedup-cli-kit.js`): neither contains the
     * substring `zip`, `tar` or `archive` anywhere.
     *
     * `gzip` and `gunzip` are not on the list: they compress or inflate ONE
     * stream and carry no entry names, so `zlib.createGzip()` says nothing about
     * an archive. winston's file transport calls it to rotate logs and then
     * joined `this.dirname` with `this.filename` (its own constructor options),
     * which this rule reported as an archive entry in three places. A real
     * tarball still names itself: `gunzip().pipe(tar.extract())` contains `tar`.
     */
    const ARCHIVE_NAME =
      /(?<!g)(?<!gun)zip|tarball|archive|untar|tarstream|\btar\b/i;
    let pending: (() => void)[];
    let EXITS: Set<string>;
    const isArchiveModule = (specifier: string | null): boolean =>
      specifier !== null && archiveModuleSet.has(specifier.toLowerCase());
    /**
     * Is this identifier bound, through scope, to something a RELATIVE module
     * exports (`const unzip = require('./unzip')`, `import { unzip } from
     * './unzip'`)? That is the project's own code, whose body is judged where
     * it is written; a call to it is not an archive library call, and its
     * name is the project's choice. unzipper's `lib/Open/directory.js` calls
     * its own `./unzip` module with an offset and a password, and was reported
     * as an extraction without validation.
     */
    const isProjectLocalBinding = (node: TSESTree.Expression): boolean =>
      resolveModuleBinding(
        node,
        context.sourceCode.getScope(node),
      )?.module.startsWith('.') === true;
    /** @vocabulary Node path API */
    const pathFns = ['join', 'resolve', 'relative', 'normalize'];
    const isPathFunctionCallee = (callee: TSESTree.Expression): boolean =>
      (callee.type === 'MemberExpression' &&
        namesOneOf(propertyName(callee), pathFns)) ||
      // `import { join } from 'node:path'` / `const { join } = require('path')`.
      // Resolved through the module graph, not matched on the callee's NAME:
      // a local function called `join` is not `path.join`.
      isNamedPathFunction(callee, pathFns);
    /**
     * `opts.path = path.resolve(path.normalize(opts.path))`: the member is
     * canonicalized and written back to itself. That statement is not a join
     * onto anything, so it cannot escape a directory; any LATER read of the
     * member (a join, a write) is judged on its own. The chain must be single
     * argument path calls ending in an assignment to the same binding and
     * property.
     */
    /**
     * Same text names the same member only when reading it has no side effect:
     * `entries[i++].path` is a different entry on each side of the `=`. Plain
     * identifiers, `this`, static properties and literal indexes are stable.
     */
    const isStableMember = (node: TSESTree.Node): boolean => {
      if (node.type === 'Identifier' || node.type === 'ThisExpression') {
        return true;
      }
      if (node.type !== 'MemberExpression') return false;
      if (
        node.computed &&
        node.property.type !== 'Literal' &&
        node.property.type !== 'Identifier'
      ) {
        return false;
      }
      return isStableMember(node.object);
    };
    const isCanonicalizedInPlace = (
      arg: TSESTree.MemberExpression,
    ): boolean => {
      let current: TSESTree.Node = arg;
      for (;;) {
        // An argument or a call is never the Program, so it has a parent.
        const parent = current.parent as TSESTree.Node;
        const kind = parent.type;
        // The same spelling on both sides of one statement is one binding:
        // a statement cannot shadow a name inside itself.
        if (kind === 'AssignmentExpression') {
          const assignment = parent as TSESTree.AssignmentExpression;
          // A STATEMENT, not an expression whose value feeds something else:
          // `path.join(dest, (entry.path = path.normalize(entry.path)))` hands
          // the unchecked entry to the join.
          return (
            assignment.parent.type === 'ExpressionStatement' &&
            assignment.operator === '=' &&
            isStableMember(arg) &&
            context.sourceCode.getText(assignment.left) ===
              context.sourceCode.getText(arg)
          );
        }
        if (kind !== 'CallExpression') return false;
        // Resolved to the path module: a method that merely shares the name
        // (`output.resolve(p)`) may do anything with the value.
        const call = parent as TSESTree.CallExpression;
        if (
          call.arguments.length !== 1 ||
          !isNamedPathFunction(call.callee, pathFns)
        ) {
          return false;
        }
        current = call;
      }
    };
    /**
     * Is this value only ever read as TEXT: part of a message that is thrown,
     * passed to an Error constructor or printed? A path that only ever appears
     * in a sentence opens no file, so it cannot write outside a directory.
     *
     * @source steipete/oracle src/browser/prompt.ts:252 — `path.resolve(cwd,
     * attachment.path)` formatted into a collision error, in a file that also
     * builds zip archives.
     *
     * Followed through a `const` that is written once and read only as text.
     * Anything else the value reaches (a call, a return, an export, an object)
     * is a use this rule cannot see the end of, so it stays reported.
     */
    const isGlobalName = (node: TSESTree.Identifier): boolean => {
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(node);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.variables.find((v) => v.name === node.name);
        if (variable) return variable.defs.length === 0;
      }
      return true;
    };
    const consumedAsText = (
      start: TSESTree.Node,
      seen: Set<TSESTree.Node> = new Set(),
    ): boolean => {
      if (seen.has(start)) return false;
      seen.add(start);
      let current = start;
      while (
        current.parent?.type === 'TemplateLiteral' ||
        (current.parent?.type === 'BinaryExpression' &&
          current.parent.operator === '+')
      ) {
        current = current.parent;
      }
      const parent = current.parent;
      // A node with no parent is not part of a program this rule can follow.
      if (parent === undefined) return false;
      if (parent.type === 'ThrowStatement') return true;
      // `Error(...)` and `new Error(...)`: only an identifier has a `name`, so
      // a method called `Error` reads `undefined` and matches nothing.
      if (
        (parent.type === 'NewExpression' || parent.type === 'CallExpression') &&
        TEXT_SINKS.has((parent.callee as TSESTree.Identifier).name) &&
        isGlobalName(parent.callee as TSESTree.Identifier)
      ) {
        return true;
      }
      // `console.warn(...)`: the object of a member call, if it is the global.
      const logger = (
        parent.type === 'CallExpression'
          ? (parent.callee as TSESTree.MemberExpression).object
          : undefined
      ) as TSESTree.Identifier | undefined;
      if (logger?.name === 'console' && isGlobalName(logger)) return true;
      if (parent.type !== 'VariableDeclarator') return false;
      const reads = context.sourceCode
        .getDeclaredVariables(parent)
        .flatMap((variable) => variable.references)
        .filter((ref) => !ref.init);
      return (
        reads.length > 0 &&
        reads.every(
          (ref) => ref.isRead() && consumedAsText(ref.identifier, seen),
        )
      );
    };
    const namesArchive = (node: TSESTree.Node): boolean => {
      if (node.type === 'Identifier') return ARCHIVE_NAME.test(node.name);
      if (node.type === 'MemberExpression') {
        return (
          namesArchive(node.object) ||
          ARCHIVE_NAME.test(propertyName(node) ?? '')
        );
      }
      return false;
    };

    /** Is this callee one of `fs`'s read-only functions, however it is spelled? */
    const isFsReader = (callee: TSESTree.Expression): boolean => {
      const binding = resolveModuleBinding(
        callee,
        context.sourceCode.getScope(callee),
      );
      if (binding === undefined) return false;
      const path =
        binding.module === 'fs/promises' ||
        binding.module === 'node:fs/promises'
          ? binding.path
          : binding.module === 'fs' && binding.path[0] === 'promises'
            ? binding.path.slice(1)
            : binding.module === 'fs'
              ? binding.path
              : [];
      return path.length === 1 && FS_READERS.has(path[0]);
    };

    /**
     * Is this receiver an archive handle that was constructed EMPTY — so it
     * holds nothing an attacker wrote and every method on it adds to it?
     *
     * Judged from the declaration, not the name: a `const` written once whose
     * initializer is a call to what an archive module exports, with no
     * argument that could be an existing archive. `new Lib()` and
     * `lib('zip', { level: 9 })` qualify; `new Lib(upload)` opens something
     * and `new Lib('./a.zip')` does too.
     */
    const isFreshArchiveHandle = (receiver: TSESTree.Node): boolean => {
      if (receiver.type !== 'Identifier') return false;
      let variable: TSESLint.Scope.Variable | undefined;
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(receiver);
        scope && !variable;
        scope = scope.upper
      ) {
        variable = scope.variables.find((v) => v.name === receiver.name);
      }
      const def = variable?.defs[0];
      if (
        variable === undefined ||
        variable.defs.length !== 1 ||
        def?.node.type !== 'VariableDeclarator' ||
        def.node.id.type !== 'Identifier' ||
        variable.references.some((ref) => ref.isWrite() && !ref.init)
      ) {
        return false;
      }
      const init = def.node.init;
      if (init?.type !== 'NewExpression' && init?.type !== 'CallExpression') {
        return false;
      }
      const binding = resolveModuleBinding(
        init.callee,
        context.sourceCode.getScope(init.callee),
      );
      if (
        binding === undefined ||
        !isArchiveModule(binding.module) ||
        binding.path.length !== 0
      ) {
        return false;
      }
      // `new Lib(x)` opens x; a plain factory call takes a format and options.
      return init.arguments.every((arg) =>
        init.type === 'NewExpression'
          ? arg.type === 'ObjectExpression'
          : arg.type === 'ObjectExpression' || arg.type === 'Literal',
      );
    };

    /**
     * Does this path only ever feed archive CREATION: a filesystem read, or a
     * method of an empty archive handle? Zip slip is a write of an entry name
     * under a destination; building an archive reads a file and names the
     * entry. Followed through a `const`, and every read of it must qualify, so
     * a path that is also written still reports.
     *
     * @source WikiDocs — archiver, JSZip and adm-zip building a download.
     */
    const feedsArchiveCreation = (node: TSESTree.Node): boolean => {
      const parent = node.parent;
      if (parent?.type === 'CallExpression' && parent.callee !== node) {
        const callee = parent.callee;
        return (
          isFsReader(callee) ||
          (callee.type === 'MemberExpression' &&
            isFreshArchiveHandle(callee.object))
        );
      }
      if (
        parent?.type !== 'VariableDeclarator' ||
        parent.init !== node ||
        parent.id.type !== 'Identifier'
      ) {
        return false;
      }
      const reads = context.sourceCode
        .getDeclaredVariables(parent)
        .flatMap((variable) => variable.references)
        .filter((ref) => !ref.init);
      return (
        reads.length > 0 &&
        reads.every(
          (ref) => ref.isRead() && feedsArchiveCreation(ref.identifier),
        )
      );
    };

    // Safety checks are implemented directly in the handlers

    /** Is this receiver a `const` bound to an object literal? */
    const isLocalObjectLiteral = (receiver: TSESTree.Node): boolean => {
      if (receiver.type !== 'Identifier') return false;
      const init = constInitializerOf(context.sourceCode, receiver);
      return init !== null && init.type === 'ObjectExpression';
    };

    /**
     * Check if this is an archive extraction operation
     */
    const isArchiveExtraction = (node: TSESTree.CallExpression): boolean => {
      const callee = node.callee;

      // Check for archive method calls (e.g., zip.extractAllTo)
      const method =
        callee.type === 'MemberExpression' ? propertyName(callee) : null;
      if (method !== null && archiveFunctions.includes(method)) {
        // A receiver the file binds to an object literal is a plain object it
        // wrote itself — `const zip = { extractAllTo: (d) => d }` — not an
        // archive handle, whatever its methods are called.
        if (isLocalObjectLiteral((callee as TSESTree.MemberExpression).object))
          return false;
        // `extractAllTo` and `extractArchive` belong to adm-zip and collide
        // with nothing. `extract`, `extractAll`, `unzip` and `untar` are
        // ordinary English: a collection extracts a field, a propagator
        // extracts a trace context, a parser extracts a match. Those need a
        // receiver that names an archive before the name means anything.
        if (!AMBIGUOUS_EXTRACTORS.has(method)) return true;
        return namesArchive((callee as TSESTree.MemberExpression).object);
      }

      // Check for standalone archive functions (e.g., extractArchive)
      if (
        callee.type === 'Identifier' &&
        archiveFunctions.includes(callee.name) &&
        !isProjectLocalBinding(callee)
      ) {
        // A bare identifier carries strictly LESS evidence than the method
        // call above: there is no receiver to name an archive. So the same
        // AMBIGUOUS_EXTRACTORS disambiguation has to apply here too, and the
        // only evidence a bare call can still offer is a destination
        // argument. The documented harm requires one anyway — Zip Slip is
        // "creating files outside of the intended extraction directory", and
        // a call that names no directory creates nothing. `untar(buf)`
        // returning entries in memory extracts nowhere; `unzip(file, dest)`
        // still reports.
        if (!AMBIGUOUS_EXTRACTORS.has(callee.name)) return true;
        return node.arguments.length >= 2;
      }

      return false;
    };

    /** A bare callee bound to one of `fns` exported by `path` / `path/posix`. */
    const isNamedPathFunction = (
      callee: TSESTree.Expression,
      fns: readonly string[],
    ): boolean => {
      const binding = resolveModuleBinding(
        callee,
        context.sourceCode.getScope(callee),
        { equivalents: { 'path/posix': 'path' } },
      );
      return (
        binding?.module === 'path' &&
        binding.path.length === 1 &&
        fns.includes(binding.path[0])
      );
    };

    /**
     * Which outcome of an `if` test means the path is contained.
     *
     * `'true'` — `p.startsWith(dest + sep)`, `ALLOWED.includes(name)`: the
     * consequent is the safe branch. `'false'` — `name.includes('..')`,
     * `rel.startsWith('..')`: the consequent is where traversal was FOUND, so
     * only the alternate (or the code after an exiting consequent) is safe.
     * `!` flips it. An `||` is safe when false if either side is, an `&&` safe
     * when true if either side is — that is what makes
     * `rel.startsWith('..') || path.isAbsolute(rel)` a guard. `null`: the test
     * proves nothing about containment.
     *
     * The old check asked only "does the test mention startsWith/includes?",
     * so a join written inside the branch the check FAILED into — the one
     * place the path is known to escape — read as validated.
     */
    const safeOutcome = (test: TSESTree.Node): 'true' | 'false' | null => {
      if (test.type === 'UnaryExpression' && test.operator === '!') {
        const inner = safeOutcome(test.argument);
        return inner === null ? null : inner === 'true' ? 'false' : 'true';
      }
      if (test.type === 'LogicalExpression') {
        const sides = new Set([
          safeOutcome(test.left),
          safeOutcome(test.right),
        ]);
        if (test.operator === '||' && sides.has('false')) return 'false';
        if (test.operator === '&&' && sides.has('true')) return 'true';
        return null;
      }
      if (
        test.type !== 'CallExpression' ||
        test.callee.type !== 'MemberExpression'
      ) {
        return null;
      }
      const method = propertyName(test.callee);
      if (method !== 'startsWith' && method !== 'includes') return null;
      // `x.startsWith('..')` and `x.includes('..')` look for traversal; any
      // other argument — a destination prefix, an allowlisted name — is a
      // containment or membership test.
      const needle = staticString(test.arguments[0]);
      const findsTraversal =
        needle !== null &&
        (method === 'includes'
          ? needle.includes('..')
          : needle.startsWith('..'));
      return findsTraversal ? 'false' : 'true';
    };
    const alwaysExits = (statement: TSESTree.Statement): boolean =>
      EXITS.has(statement.type) ||
      (statement.type === 'BlockStatement' &&
        statement.body.some((inner) => EXITS.has(inner.type)));

    /**
     * An `if` used as a guard clause: the branch where the test says "escaped"
     * always leaves, so everything after the `if` runs only when contained.
     */
    const isGuardClause = (statement: TSESTree.Statement): boolean => {
      if (statement.type !== 'IfStatement') return false;
      const safe = safeOutcome(statement.test);
      if (safe === 'false') return alwaysExits(statement.consequent);
      return (
        safe === 'true' &&
        statement.alternate != null &&
        alwaysExits(statement.alternate)
      );
    };

    /** The statements `container` holds, if it is a statement list. */
    const statementsOf = (
      container: TSESTree.Node,
    ): readonly TSESTree.Node[] | null => {
      if (container.type === 'BlockStatement' || container.type === 'Program') {
        return container.body;
      }
      return container.type === 'SwitchCase' ? container.consequent : null;
    };

    /**
     * `const p = path.resolve(dest, entry.name)` followed, in the same block,
     * by a guard clause whose test reads `p` — or reads a `const` built by
     * `path.relative(…, p)` — before anything else touches `p`.
     *
     * The documented fix, and the one every advisory prints. It used to be
     * reported: the validation search walked only the join's ancestors, and
     * the check sits beside the declaration, not above it.
     */
    const isCheckedAfterBinding = (init: TSESTree.Node): boolean => {
      const declarator = init.parent;
      if (
        declarator?.type !== 'VariableDeclarator' ||
        declarator.id.type !== 'Identifier'
      ) {
        return false;
      }
      const declaration = declarator.parent;
      const list = statementsOf(declaration.parent);
      if (list === null) return false;
      /** Bindings whose test, in a guard, is a test of `p`. */
      const subjects = [...context.sourceCode.getDeclaredVariables(declarator)];
      const reads = (node: TSESTree.Node): boolean =>
        subjects.some((variable) =>
          variable.references.some(
            (ref) =>
              !ref.init &&
              ref.identifier.range[0] >= node.range[0] &&
              ref.identifier.range[1] <= node.range[1],
          ),
        );
      for (const sibling of list.slice(list.indexOf(declaration) + 1)) {
        if (isGuardClause(sibling as TSESTree.Statement)) {
          if (reads((sibling as TSESTree.IfStatement).test)) return true;
        }
        if (!reads(sibling)) continue;
        // `const rel = path.relative(dest, p)` — a derived subject, not a use.
        if (
          sibling.type === 'VariableDeclaration' &&
          sibling.declarations[0].init?.type === 'CallExpression' &&
          sibling.declarations[0].init.callee.type === 'MemberExpression' &&
          propertyName(sibling.declarations[0].init.callee) === 'relative'
        ) {
          subjects.push(
            ...context.sourceCode.getDeclaredVariables(sibling.declarations[0]),
          );
          continue;
        }
        // Anything else that touches `p` before a guard uses it unchecked.
        return false;
      }
      return false;
    };

    /**
     * Check if path has been validated or sanitized
     * Detects patterns like:
     * - validatePath(), sanitizePath() custom functions
     * - path.basename() sanitization
     * - the safe branch of an enclosing containment check
     * - a guard clause before the join, in any enclosing block
     * - the join bound to a name that a guard clause then checks
     */
    const isPathValidated = (pathNode: TSESTree.Node): boolean => {
      let child: TSESTree.Node = pathNode;
      let current: TSESTree.Node | undefined = pathNode;

      while (current) {
        // Check for custom validation function wrappers
        if (
          current.type === 'CallExpression' &&
          current.callee.type === 'Identifier' &&
          pathValidationFunctions.includes(current.callee.name)
        ) {
          return true;
        }

        // Check for path.basename() sanitization
        if (
          current.type === 'CallExpression' &&
          current.callee.type === 'MemberExpression' &&
          current.callee.object.type === 'Identifier' &&
          current.callee.object.name === 'path' &&
          propertyName(current.callee) === 'basename'
        ) {
          return true;
        }

        // The join need not be the whole initializer: `const tmp =
        // path.join(dest, entry.name) + '.part'` binds the same path, and the
        // guard that reads `tmp` checks it.
        if (isCheckedAfterBinding(current)) return true;

        if (current.type === 'IfStatement') {
          const safe = safeOutcome(current.test);
          // Inside the test, the join IS the check being made
          // (`if (!path.resolve(dest, e).startsWith(dest)) throw`).
          if (child === current.test && safe !== null) return true;
          if (child === current.consequent && safe === 'true') return true;
          if (child === current.alternate && safe === 'false') return true;
        }

        // A guard clause earlier in any enclosing block.
        const list = statementsOf(current);
        if (list !== null) {
          for (const sibling of list) {
            if (sibling === child) break;
            if (isGuardClause(sibling as TSESTree.Statement)) return true;
          }
        }

        child = current;
        current = current.parent as TSESTree.Node;
      }

      return false;
    };

    /**
     * node-tar's `extract` / `x`, which refuses `..` segments and absolute
     * paths unless the caller opts out with `preservePaths: true`.
     *
     * Judged from the module binding (`import * as tar from 'tar'`,
     * `import { extract } from 'tar'`, `require('tar')`), never from the name
     * `tar`, and only when the options are an object literal that visibly
     * leaves `preservePaths` off: options held in a variable, a spread, or
     * `preservePaths: true` may switch the protection off, so they report.
     *
     * @source budibase/budibase packages/backend-core/src/objectStore: four
     * `tar.extract({ file, cwd })` calls reported as unvalidated extraction.
     */
    const isNodeTarExtraction = (node: TSESTree.CallExpression): boolean => {
      const binding = resolveModuleBinding(
        node.callee,
        context.sourceCode.getScope(node.callee),
      );
      // `tar.extract` and `tar.x`; a longer path (`tar.extract.call`) is some
      // other member of the module.
      if (
        binding?.module !== 'tar' ||
        !NODE_TAR_EXTRACT.has(binding.path.join('.'))
      ) {
        return false;
      }
      const options = node.arguments[0] as TSESTree.Node | undefined;
      return (
        options?.type === 'ObjectExpression' &&
        options.properties.every(
          (property) =>
            property.type === 'Property' &&
            objectKeyName(property) !== null &&
            (objectKeyName(property) !== 'preservePaths' ||
              (property.value as TSESTree.Literal).value === false),
        )
      );
    };

    /**
     * Check if this uses a safe library
     * Safe libraries have built-in path validation or are known to be secure
     */
    const isSafeLibrary = (node: TSESTree.CallExpression): boolean => {
      const callee = node.callee;

      // Check for method calls on safe library instances (e.g., yauzl.open())
      if (
        callee.type === 'MemberExpression' &&
        callee.object.type === 'Identifier' &&
        safeLibraries.includes(callee.object.name)
      ) {
        return true;
      }

      // Check for direct calls to safe library functions (e.g., extract(file, opts))
      // This handles patterns like: const extract = require('extract-zip'); extract(...)
      if (callee.type === 'Identifier') {
        const name = callee.name.toLowerCase();
        if (
          name === 'extract' ||
          safeLibraries.some((lib) => name.includes(lib.toLowerCase()))
        ) {
          return true;
        }
      }

      return false;
    };

    return {
      before() {
        const options = context.options[0] || {};
        archiveEntryFields = new Set<string>(
          options.archiveEntryFields ?? DEFAULT_ARCHIVE_ENTRY_FIELDS,
        );
        ({
          archiveFunctions = [
            'extract',
            'extractAll',
            'extractAllTo',
            'unzip',
            'untar',
            'extractArchive',
          ],
          pathValidationFunctions = [
            'validatePath',
            'sanitizePath',
            'checkPath',
            'safePath',
          ],
          safeLibraries = [
            'yauzl',
            'safe-archive-extract',
            'tar-stream',
            'unzipper',
          ],
          archiveModules = DEFAULT_ARCHIVE_MODULES,
          reportWithoutArchiveContext = false,
        } = options);

        filename = context.filename;
        archiveModuleSet = new Set(
          archiveModules.map((name) => name.toLowerCase()),
        );

        /**
         * Does this file work with archives at all?
         *
         * True when it imports or requires an archive module, or when it contains
         * an archive-extraction call. Collected across the whole file before any
         * judgement is made, so a `require('adm-zip')` below the extraction still
         * counts — a rule that depended on statement order would be reporting on
         * formatting.
         */
        hasArchiveContext = reportWithoutArchiveContext;

        /** Shapes deferred to Program:exit, once archive context is known. */
        pending = [];

        /** Does this statement always leave the enclosing list? */
        EXITS = new Set([
          'ReturnStatement',
          'ThrowStatement',
          'ContinueStatement',
          'BreakStatement',
        ]);
      },
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        if (isArchiveModule(node.source.value)) hasArchiveContext = true;
      },

      NewExpression(node: TSESTree.NewExpression) {
        if (namesArchive(node.callee)) hasArchiveContext = true;
      },

      'Program:exit'() {
        for (const report of pending) report();
      },

      // Check archive extraction calls
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type === 'Identifier' &&
          node.callee.name === 'require' &&
          isArchiveModule(staticString(node.arguments[0]))
        ) {
          hasArchiveContext = true;
        }
        // `namesArchive` only — NOT `isArchiveExtraction`. The latter matches a
        // bare `.extract()` on any receiver, so letting it establish context
        // made the rule circular: the call being judged was its own evidence
        // that the file handles archives.
        //
        // Measured 2026-08-25: 22 of 28 findings on passbolt/passbolt_styleguide
        // were `this.extract("id")` in entity-collection models, and all three
        // on nioc/node-red-contrib-opentelemetry were
        // `propagator.extract(context.active(), headers, getter)` — OpenTelemetry
        // trace-context propagation. Neither file contains the substring `zip`,
        // `tar` or `archive` anywhere. A password manager would have received a
        // pull request whose entire content was that mistake.
        if (namesArchive(node.callee) && !isProjectLocalBinding(node.callee)) {
          hasArchiveContext = true;
        }
        if (
          isArchiveExtraction(node) &&
          !isSafeLibrary(node) &&
          !isNodeTarExtraction(node)
        ) {
          // An `@safe` annotation covers the statement it sits directly above
          // — and everything inside it, so one on a function covers that
          // function. It used to be ANY block comment containing `@safe`
          // anywhere in the file, so a `/** @safe */` in a file header
          // silenced every extraction below it, while `// @safe` written
          // right above the call was ignored.
          const sourceCode = context.sourceCode;
          let hasSafeAnnotation = false;
          for (
            let annotated: TSESTree.Node | undefined = node;
            annotated && !hasSafeAnnotation;
            annotated = annotated.parent
          ) {
            if (!/Statement|Declaration/.test(annotated.type)) continue;
            hasSafeAnnotation = sourceCode
              .getCommentsBefore(annotated)
              .some((comment) => /@safe\b/.test(comment.value));
          }

          if (hasSafeAnnotation) {
            return; // Skip reporting if marked as safe
          }

          // Check if destination is dangerous
          // adm-zip's `extractAllTo(dest)` and `unzip(dest)` take the
          // destination first; every other extractor, method or bare
          // function (`extractArchive(file, dest)`), takes it second. A
          // missing argument is `undefined` either way, which names no text.
          const args = node.arguments;
          const extractor =
            node.callee.type === 'MemberExpression'
              ? propertyName(node.callee)
              : null;
          const destArg: TSESTree.Node | undefined = namesOneOf(
            extractor,
            DESTINATION_FIRST,
          )
            ? args[0]
            : args[1];

          const destText = staticString(destArg) ?? '';
          const isDestDangerous = isDangerousDestination(destText);
          const isMethodCall = node.callee.type === 'MemberExpression';

          if (isMethodCall) {
            // Method calls report unsafeArchiveExtraction unless destination is a safe relative path
            const isSafeRelativePath =
              destText.startsWith('./') || destText.startsWith('../');

            if (!isSafeRelativePath) {
              context.report({
                node,
                messageId: 'unsafeArchiveExtraction',
                data: {
                  filePath: filename,
                  line: String(node.loc?.start.line ?? 0),
                },
              });
            }
            // For safe relative paths, don't report any error

            // Additionally report dangerous destination for dangerous destinations.
            // `isDestDangerous` implies `destArg` is a string Literal (destText
            // is derived from it), so no `|| node` fallback is needed here.
            if (isDestDangerous && destArg) {
              context.report({
                node: destArg,
                messageId: 'dangerousArchiveDestination',
                data: {
                  filePath: filename,
                  line: String(node.loc?.start.line ?? 0),
                },
              });
            }
          } else {
            // Standalone calls: report dangerousArchiveDestination for dangerous destinations, unsafeArchiveExtraction otherwise
            if (isDestDangerous) {
              context.report({
                node,
                messageId: 'dangerousArchiveDestination',
                data: {
                  filePath: filename,
                  line: String(node.loc?.start.line ?? 0),
                },
              });
            } else {
              context.report({
                node,
                messageId: 'unsafeArchiveExtraction',
                data: {
                  filePath: filename,
                  line: String(node.loc?.start.line ?? 0),
                },
              });
            }
          }
        }

        // Check for path.join or similar operations with archive entry names
        const callee = node.callee;
        if (isPathFunctionCallee(callee)) {
          // Check arguments for potential archive entry usage
          const args = node.arguments;
          for (const arg of args) {
            if (
              arg.type === 'MemberExpression' &&
              namesOneOf(propertyName(arg), archiveEntryFields)
            ) {
              // This looks like path.join(dest, entry.name) — but only if an
              // archive is involved. `entry` is just as often an
              // `fs.readdirSync` Dirent, whose name the local filesystem
              // authored, and `require.resolve(args.path)` is not an archive
              // at all.
              if (
                !isPathValidated(arg) &&
                !consumedAsText(node) &&
                !feedsArchiveCreation(node)
              ) {
                pending.push(() => {
                  if (!hasArchiveContext) return;
                  if (isCanonicalizedInPlace(arg)) return;
                  context.report({
                    node: arg,
                    messageId: 'unvalidatedArchivePath',
                    data: {
                      filePath: filename,
                      line: String(node.loc?.start.line ?? 0),
                    },
                  });
                });
              }
            }
          }
        }
      },

      /**
       * A `../` inside a string literal.
       *
       * Narrowed to literals that sit INSIDE an archive-extraction call. The
       * handler used to also fire on any literal in a declarator whose name
       * contained `path`, `file`, `entry`, `archive`, `zip` or `tar` — which is
       * every relative import path and every glob in a build script, and was
       * five of the eight corpus findings. A traversal sequence an author typed
       * into their own source is not an attacker-authored archive entry; it is
       * a relative path.
       */
      Literal(node: TSESTree.Literal) {
        if (typeof node.value !== 'string') {
          return;
        }

        if (!containsPathTraversal(node.value)) return;

        let current: TSESTree.Node | undefined = node;
        while (current) {
          if (
            current.type === 'CallExpression' &&
            isArchiveExtraction(current)
          ) {
            context.report({
              node,
              messageId: 'pathTraversalInArchive',
              data: {
                filePath: filename,
                line: String(node.loc?.start.line ?? 0),
              },
            });
            return;
          }
          current = current.parent as TSESTree.Node;
        }

        // Dangerous-destination check lives in the CallExpression handler; the
        // previous "fire on any /etc or /home literal" logic produced false
        // positives on unrelated calls (fs.readFileSync, exec, …).
      },

      // A `VariableDeclarator` handler used to sit here. Its body was EMPTY —
      // an `if` guarding three comment lines that said "simplified check - in
      // practice we'd need more sophisticated analysis". It matched on
      // `varName.includes('entry') || varName.includes('file')`, so it read as
      // a name heuristic AND did nothing, which is the worst of both: it looked
      // like coverage in review and produced no finding ever. Removed rather
      // than repaired; the CallExpression path above is what actually decides.
    };
  },
});
