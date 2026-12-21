/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-commented-code
 * Detects commented-out code blocks
 *
 * @see https://rules.sonarsource.com/javascript/RSPEC-125/
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';

type MessageIds = 'commentedCode' | 'removeCode' | 'useVersionControl';

export interface Options {
  /** Ignore single-line comments. Default: false */
  ignoreSingleLine?: boolean;

  /** Ignore comments in test files. Default: true */
  ignoreInTests?: boolean;

  /** Minimum lines of commented code to trigger. Default: 1 */
  minLines?: number;
}

type RuleOptions = [Options?];

/**
 * Check if a comment block contains code-like patterns
 */
function looksLikeCode(comment: string, isBlockComment: boolean): boolean {
  // A JSDoc block is DOCUMENTATION, and the code inside an `@example` is
  // deliberate — the one place a comment is supposed to contain code.
  //
  // Found on the 20-repository ledger, where `/**` was the single largest new
  // shape: mongoose alone documents most of its API with examples. Skipping
  // the block is the honest answer, because there is no way to tell an
  // `@example` body from commented-out code by looking at the body.
  //
  // Deliberately NOT extended to a plain `/* … */`, which IS how people comment
  // code out. Only `/**` — the JSDoc marker — is exempt.
  // Matched on a LEADING `*`, not on `/**`. ESLint's `comment.value` excludes
  // the delimiters, so a JSDoc block arrives here as `* Does a thing…` and a
  // `/^\/\*\*/` test can never fire. The `/*!` guard removed earlier had the
  // same flaw — it was dead code for this reason, not because the paren fix
  // covered it, though the paren fix does cover it.
  // No leading-whitespace allowance, deliberately. `/**…` arrives as `*…` and
  // matches; a plain `/*\n * …` arrives as `\n * …` and does not, because `\s`
  // would otherwise swallow the newline and exempt the very shape people use to
  // comment code out.
  if (isBlockComment && comment.startsWith('*')) {
    return false;
  }

  // NOTE: no special case for the terser `/*!` "preserve" banner. One was
  // written here first, on the reasoning that a legal notice is never code —
  // true, but redundant: what made every banner report was `Copyright (c)`
  // matching the call pattern, and tightening that pattern to reject a gap
  // before the paren already covers it. The guard was unreachable, so it is
  // gone rather than sitting here looking load-bearing. `/**` is different:
  // it is reachable, and it carries thousands of findings.

  // Remove comment markers for pattern matching
  let text = comment;
  if (isBlockComment) {
    // Remove /* and */ markers and any leading * on each line
    text = text.replace(/^\s*\/\*+/, '').replace(/\*+\/\s*$/, '');
    // Remove leading * from each line in block comments
    text = text
      .split('\n')
      .map((line) => line.replace(/^\s*\*+\s*/, ''))
      .join('\n');
  } else {
    // Remove // markers
    text = text
      .split('\n')
      .map((line) => line.replace(/^\s*\/\/+\s*/, ''))
      .join('\n');
  }

  // Split into lines and check each line
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return false;
  }

  /**
   * Shapes that are code whatever they end with.
   *
   * The terminator test below is a proxy for "is this a sentence", and it is a
   * good one for a line that merely OPENS with a keyword. It is far too blunt
   * for a line that is unmistakably a statement: an adversarial wave found
   * `// const timeout = 5000`, `// import fs from "fs"` and
   * `// throw new Error("x")` all going silent, which is much more than the
   * `// x = 1` the trade was documented as costing.
   *
   * Each of these carries structure prose does not: a binding with an
   * initializer, a module specifier, a constructed throw, a call on a member
   * chain, an arrow, or a strict comparison.
   */
  const STRUCTURAL_CODE = [
    /^(const|let|var)\s+[A-Za-z_$][\w$]*(\s*:[^=]+)?\s*=/,
    /^import\s+[^;]*\bfrom\b/,
    /^import\s+["']/,
    /^export\s+(default|const|let|var|function|class|\{|\*)/,
    // `throw` and `await` need a CALL shape after them. Bare `^await\s` matched
    // "await for the retry window to elapse", which is a sentence — the same
    // trap the keyword patterns fell into, one keyword further along.
    /^throw\s+new\s+[A-Za-z_$]/,
    // `[` alongside `.` and `(`: commented-out code is code, and
    // `await client['connect']()` is as much a call as `await client.connect()`.
    // A minifier's output pasted into a comment is still commented-out code.
    /^(throw|await|yield)\s+[A-Za-z_$][\w$]*\s*[.([]/,
    /^return\s+(new|await)\s/,
    /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\[\s*['"][^'"]+['"]\s*\])+\s*\(/,
    /=>/,
    /===|!==/,
    /^@[A-Za-z_$][\w$]*\s*\(/,
    /^<[A-Z][\w$]*[\s/>]/,
  ];

  const LABEL_OR_ASSIGN = /^[a-zA-Z_$][a-zA-Z0-9_$]*\s*([=:])\s*/;

  /**
   * Two bare words back-to-back, with nothing between them but whitespace,
   * cannot be one JS expression after a COLON — a label's body is a single
   * expression (`foo: bar()`, `foo: 1 + 2`), and a label followed by a run of
   * such words is prose that merely starts like a label, e.g.
   * `Always: scoped log statement (function-specific log group)` — the
   * trailing parenthetical gives it a code-like ending, but "scoped log
   * statement" is not valid after any operator.
   *
   * Deliberately NOT applied after `=`: unlike a label, several real
   * right-hand sides are themselves two bare words with no operator between
   * them — `new Foo`, `typeof value`, `await client` — because `new`,
   * `typeof`, `await`, `yield`, `void` and `delete` take their operand
   * directly. Reusing this guard for `=` turned `x = new Foo();`,
   * `x = typeof value;` and `x = await client.connect();` silent.
   */
  const BARE_WORD_RUN = /^[A-Za-z_$][\w$]*\s+[A-Za-z_$]/;

  const codePatterns = [
    /^(const|let|var|function|class|return|import|export)\s+/,
    // `if`/`for`/`while` open a statement only with a paren; `if the format
    // property is …` is a sentence that starts with a keyword.
    /^(if|for|while)\s*\(/,
    LABEL_OR_ASSIGN,
    // No whitespace before the paren. `foo(x)` is a call; `Copyright (c)` and
    // `Authn (classic) api` are prose with a parenthetical, and allowing the
    // gap made every legal banner on the corpus a finding.
    /^[a-zA-Z_$][a-zA-Z0-9_$]*\(/,
    /^[{}[\]]/,
  ];

  /**
   * A bare URL is not code, whatever the scheme looks like.
   *
   * `https://example.com/x#y` matched the `ident:` assignment pattern — `https:`
   * reads as a label — so every documentation link in a comment reported.
   */
  const URL_LINE = /^[a-z][a-z0-9+.-]*:\/\//i;

  /**
   * A keyword or call followed by plain words is a sentence that starts like
   * code: `Number() rejects trailing garbage (...);`, `return the original path
   * in case ...`. In JS a call or a `return` operand is not followed by a bare
   * identifier, except the word operators and the unary keywords below.
   */
  const WORD_OPERATOR = '(?:in|instanceof|as|satisfies|of)';
  const PROSE_AFTER_CODE_START = [
    new RegExp(
      `^[A-Za-z_$][\\w$]*\\([^)]*\\)\\s+(?!${WORD_OPERATOR}\\b)[A-Za-z_$]`,
    ),
    new RegExp(
      `^return\\s+(?!(?:new|typeof|await|yield|void|delete|function|class|async)\\b)[A-Za-z_$][\\w$]*\\s+(?!${WORD_OPERATOR}\\b)[A-Za-z_$]`,
    ),
  ];

  /** A statement ends in punctuation; a sentence ends in a word. */
  const ENDS_LIKE_CODE = /[;{},()[\]]$|=>$/;

  // Count how many lines look like code
  let codeLikeLines = 0;

  // Check if any line looks like code (but not a TODO comment)
  for (const line of lines) {
    // Skip TODO/FIXME comments
    if (/^(TODO|FIXME|HACK|XXX)/i.test(line)) {
      continue;
    }

    // A link is a reference, not commented-out code.
    if (URL_LINE.test(line)) {
      continue;
    }

    // Commented-out code is COPIED from source, so it keeps its punctuation.
    // English prose does not. Without this, every comment that happens to open
    // with a JavaScript keyword reported:
    //
    //   // for widget / idx-js backward compatibility
    //   // if no key is passed, all cookies are returned
    //   // let existing promise finish to prevent running into loops
    //   // return all cookies when no args is provided
    //   // fetch() can throw exceptions
    //
    // Each matches a pattern below on its first word alone. None ends the way
    // a statement does.
    //
    // Known trade: a terminator-less fragment such as `// x = 1` is no longer
    // reported. Real commented-out code is lifted from a file that had
    // semicolons; prose that ends in punctuation is rare. Measured on the
    // pinned corpus this removed ~1,400 findings and cost no true positive
    // that could be found by inspection.
    // A structural shape is code regardless of how the line ends; only the
    // weak patterns below need the sentence test.
    if (
      !STRUCTURAL_CODE.some((pattern) => pattern.test(line)) &&
      !ENDS_LIKE_CODE.test(line)
    ) {
      continue;
    }

    if (STRUCTURAL_CODE.some((pattern) => pattern.test(line))) {
      codeLikeLines++;
      continue;
    }

    if (PROSE_AFTER_CODE_START.some((pattern) => pattern.test(line))) {
      continue;
    }

    // Check if line matches code patterns
    for (const pattern of codePatterns) {
      if (pattern === LABEL_OR_ASSIGN) {
        const match = LABEL_OR_ASSIGN.exec(line);
        if (
          match &&
          match[1] === ':' &&
          BARE_WORD_RUN.test(line.slice(match[0].length))
        ) {
          continue; // prose after the label, not an expression
        }
      }
      if (pattern.test(line)) {
        codeLikeLines++;
        break; // Count each line only once
      }
    }
  }

  // Consider it code if at least one line looks like code
  return codeLikeLines > 0;
}

/**
 * Count lines in a comment
 * For single-line comments, the value doesn't include newlines, so we count 1
 * For multi-line comments, we count the newlines in the value + 1
 */
function countCommentLines(comment: string): number {
  if (!comment) return 0;
  const newlineCount = (comment.match(/\n/g) || []).length;
  // If there are newlines, it's a multi-line comment (newlineCount + 1 lines)
  // If no newlines, it's a single-line comment (1 line)
  return newlineCount > 0 ? newlineCount + 1 : 1;
}

export const noCommentedCode = createRule<RuleOptions, MessageIds>({
  name: 'no-commented-code',
  /**
   * Not reported inside generated files.
   *
   * Commented-out code in generated output is the generator's template, not a decision anyone made here.
   *
   * The line, from #671 and #686: a rule opts out where its judgement cannot
   * be ACTED ON where it is raised. A security rule finding a hardcoded secret
   * in generated output still reports, because that file ships and the fix
   * belongs in the generator — this is not a blanket "generated code is
   * exempt" policy.
   */
  skipGeneratedFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-commented-code.md',
      description: 'Detects commented-out code blocks',
    },
    hasSuggestions: true,
    messages: {
      commentedCode: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Commented code',
        description: 'Commented-out code detected ({{lines}} lines)',
        severity: 'LOW',
        fix: 'Remove commented code or use version control for history',
        documentationLink:
          'https://rules.sonarsource.com/javascript/RSPEC-125/',
      }),
      removeCode: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Remove Code',
        description: 'Remove commented code block',
        severity: 'LOW',
        fix: 'Delete the commented code block',
        documentationLink:
          'https://rules.sonarsource.com/javascript/RSPEC-125/',
      }),
      useVersionControl: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Git',
        description: 'Use version control for code history',
        severity: 'LOW',
        fix: 'Delete commented code and use git history instead',
        documentationLink: 'https://git-scm.com/docs/git-log',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignoreSingleLine: {
            type: 'boolean',
            default: false,
            description: 'Ignore single-line comments',
          },
          ignoreInTests: {
            type: 'boolean',
            default: true,
            description: 'Ignore comments in test files',
          },
          minLines: {
            type: 'number',
            default: 1,
            minimum: 1,
            description: 'Minimum lines of commented code to trigger',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      ignoreSingleLine: false,
      ignoreInTests: true,
      minLines: 1,
    },
  ],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let ignoreSingleLine: boolean;
    let ignoreInTests: boolean;
    let minLines: number;
    let sourceCode: Readonly<TSESLint.SourceCode>;

    /**
     * Check comment nodes
     */
    function checkComment(node: TSESTree.Comment) {
      try {
        const commentText = node.value || '';
        const isBlockComment = node.type === 'Block';
        const lines = countCommentLines(commentText);

        // Skip single-line comments if configured
        if (ignoreSingleLine && lines === 1 && !isBlockComment) {
          return;
        }

        // Skip if below minimum lines
        if (lines < minLines) {
          return;
        }

        // Check if it looks like code
        if (looksLikeCode(commentText, isBlockComment)) {
          context.report({
            node,
            messageId: 'commentedCode',
            data: {
              lines: String(lines),
            },
            suggest: [
              {
                messageId: 'removeCode',
                fix: (fixer: TSESLint.RuleFixer) => {
                  try {
                    // Remove the entire comment
                    return fixer.remove(node);
                  } catch {
                    return null;
                  }
                },
              },
              {
                messageId: 'useVersionControl',
                fix: () => null,
              },
            ],
          });
        }
      } catch {
        // Silently skip if there's an error processing the comment
        return;
      }
    }

    /**
     * Whether live source sits between two comments.
     *
     * Asked of the token stream rather than of line numbers: blank lines and
     * intervening non-code comments are fine to group across, a statement is
     * not. `getTokenAfter` with `includeComments: false` skips comments, so
     * the next token it yields is the first real code after `before` — if it
     * starts before `after` does, the two comments are not adjacent.
     */
    function hasCodeBetween(
      before: TSESTree.Comment,
      after: TSESTree.Comment,
    ): boolean {
      const nextToken = sourceCode.getTokenAfter(before, {
        includeComments: false,
      });
      return nextToken !== null && nextToken.range[0] < after.range[0];
    }

    return {
      before() {
        const [options = {}] = currentOptions();
        ({
          ignoreSingleLine = false,
          ignoreInTests = true,
          minLines = 1,
        } = options || {});

        const filename = context.filename;
        const isTestFile =
          ignoreInTests && /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename);

        if (isTestFile) {
          return false;
        }

        sourceCode = context.sourceCode;
        return true;
      },
      Program() {
        const comments = sourceCode.getAllComments();

        // Group consecutive comments that look like code
        const groupedComments: TSESTree.Comment[][] = [];
        let currentGroup: TSESTree.Comment[] = [];

        for (let i = 0; i < comments.length; i++) {
          const comment = comments[i];
          const commentText = comment.value || '';
          const isBlockComment = comment.type === 'Block';

          // Check if this comment looks like code
          if (looksLikeCode(commentText, isBlockComment)) {
            // "Consecutive" has to mean consecutive IN THE SOURCE, not merely
            // consecutive within the filtered stream of code-like comments.
            // The group's suggestion removes [first.start, last.end] as ONE
            // range, so any live statement between two members is deleted
            // along with them. Without this boundary the two comments can sit
            // 500 lines apart and a Quick Fix labelled "Delete the commented
            // code block" takes all 500 lines with them — measured on
            // burgee's vendored ora/test.js, where the range was 5,604
            // characters and the result did not parse.
            const previous = currentGroup[currentGroup.length - 1];
            if (previous && hasCodeBetween(previous, comment)) {
              groupedComments.push([...currentGroup]);
              currentGroup = [];
            }
            currentGroup.push(comment);
          } else {
            // If current group has comments, add it to grouped comments
            if (currentGroup.length > 0) {
              groupedComments.push([...currentGroup]);
              currentGroup = [];
            }
          }
        }

        // Handle any remaining group
        if (currentGroup.length > 0) {
          groupedComments.push(currentGroup);
        }

        // Process each group
        groupedComments.forEach((group) => {
          if (group.length === 1) {
            // Single comment - use the standard checkComment function
            checkComment(group[0]);
          } else {
            // Multiple consecutive comments - report as one error
            const firstComment = group[0];
            const totalLines = group.reduce((sum, comment) => {
              const commentText = comment.value || '';
              return sum + countCommentLines(commentText);
            }, 0);

            if (totalLines >= minLines) {
              context.report({
                node: firstComment,
                messageId: 'commentedCode',
                data: {
                  lines: String(totalLines),
                },
                suggest: [
                  {
                    messageId: 'removeCode',
                    fix: (fixer: TSESLint.RuleFixer) => {
                      try {
                        // Remove the entire range of consecutive comments
                        return fixer.removeRange([
                          group[0].range[0],
                          group[group.length - 1].range[1],
                        ]);
                      } catch {
                        return null;
                      }
                    },
                  },
                  {
                    messageId: 'useVersionControl',
                    fix: () => null,
                  },
                ],
              });
            }
          }
        });
      },
    };
  },
});
