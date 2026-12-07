/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Quadratic cost from retrying the START position — no nested quantifier.
 *
 * An unanchored pattern is attempted at every offset. When a greedy unbounded
 * run can be followed by a failure, every offset inside the run repeats the
 * whole run, so the cost is quadratic in the run's length. The NFA analyser
 * looks for ambiguity inside ONE attempt and clears these.
 *
 * Two shapes, each TIMED in Node 24 at n = 40,000 (see `start-retry.test.ts`):
 *
 *   A. a trailing run: `\/+$`, `(.)\/+$`, `\s+$`        ~615 ms
 *   B. a greedy match-anything prefix then a required
 *      element: `[\s\S]*<tag`                            ~626 ms
 *
 * The check is deliberately narrow. It answers only for a pattern that is a
 * single alternative made of exactly those parts, and abstains on everything
 * else (a start anchor, a sticky flag, a bounded run, alternation, lookaround)
 * rather than guess. `.*x` and lazy runs are quadratic too; they are left out
 * because they are far more common in code that never sees long input, and a
 * rule with this one's false-positive record does not widen on reasoning alone.
 */
import type { Alternative, Node, Pattern, Quantifier } from './ast';
import type { Flags } from './char-classes';
import {
  allChars,
  isCharacterLike,
  lineTerminatorChars,
  toCharSet,
} from './char-classes';

const isUnboundedRun = (node: Node): node is Quantifier =>
  node.type === 'Quantifier' && node.max === Infinity;

/** The one character a prefix element consumes, or undefined if it is anything else. */
function singleCharOf(node: Node, flags: Flags) {
  if (isCharacterLike(node)) return toCharSet(node, flags);
  if (
    node.type === 'CapturingGroup' &&
    node.alternatives.length === 1 &&
    node.alternatives[0].elements.length === 1 &&
    isCharacterLike(node.alternatives[0].elements[0])
  ) {
    return toCharSet(node.alternatives[0].elements[0], flags);
  }
  return undefined;
}

export function retriesStartQuadratically(
  pattern: Pattern,
  flags: Flags,
  sticky: boolean,
): boolean {
  if (sticky || pattern.alternatives.length !== 1) return false;
  const elements = (pattern.alternatives[0] as Alternative).elements;

  // A. [one optional char] + unbounded run + `$`
  const last = elements[elements.length - 1];
  if (
    elements.length >= 2 &&
    elements.length <= 3 &&
    last.type === 'Assertion' &&
    last.kind === 'end'
  ) {
    const run = elements[elements.length - 2];
    if (!isUnboundedRun(run) || !isCharacterLike(run.element)) return false;
    const runSet = toCharSet(run.element, flags);
    // The run must be able to end at something `$` rejects.
    const rejected = allChars(flags).without(
      flags.multiline ? runSet.union(lineTerminatorChars(flags)) : runSet,
    );
    if (rejected.isEmpty) return false;
    if (elements.length === 3) {
      // Offsets inside the run only retry it when the prefix can sit on a run
      // character; `a\/+$` is attempted at its `a`s only.
      const prefix = singleCharOf(elements[0], flags);
      return prefix !== undefined && !prefix.intersect(runSet).isEmpty;
    }
    return true;
  }

  // B. greedy match-anything run first, then something required that can fail
  const first = elements[0];
  if (
    elements.length >= 2 &&
    first !== undefined &&
    isUnboundedRun(first) &&
    first.greedy &&
    isCharacterLike(first.element) &&
    toCharSet(first.element, flags).isAll
  ) {
    return elements
      .slice(1)
      .some(
        (el) =>
          isCharacterLike(el) || (el.type === 'Quantifier' && el.min >= 1),
      );
  }
  return false;
}
