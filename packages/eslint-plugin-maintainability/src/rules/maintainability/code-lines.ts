/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';

/** Lines of `loc` that hold something other than whitespace and comments. */
export function codeLineCount(
  sourceCode: Readonly<TSESLint.SourceCode>,
  loc: TSESTree.SourceLocation,
): number {
  // Every line any token touches; a multi-line template or string counts fully.
  const lines = new Set<number>();
  for (const token of sourceCode.ast.tokens) {
    for (
      let line = token.loc.start.line;
      line <= token.loc.end.line;
      line += 1
    ) {
      if (line >= loc.start.line && line <= loc.end.line) lines.add(line);
    }
  }
  return lines.size;
}
