/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noDuplicateBranchBody } from './no-duplicate-branch-body';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-duplicate-branch-body', noDuplicateBranchBody, {
  valid: [
    {
      name: 'single-statement branches without braces',
      code: 'if (a) x(); else if (b) x();',
    },
    {
      name: 'different bodies',
      code: 'if (a) { x(); y(); } else if (b) { x(); z(); }',
    },
    {
      name: 'single-statement bodies are left alone',
      code: 'if (a) { return 1; } else if (b) { return 2; } else if (c) { return 1; }',
    },
    {
      name: 'every branch identical is no-all-identical-branches',
      code: 'if (a) { x(); y(); } else { x(); y(); }',
    },
    {
      name: 'every case identical is no-all-identical-branches',
      code: 'switch (k) { case 1: x(); y(); break; default: x(); y(); }',
    },
    {
      name: 'fallthrough labels',
      code: 'switch (k) { case 1: case 2: x(); y(); break; case 3: z(); }',
    },
    {
      name: 'a break with a label counts as a statement',
      code: 'out: for (;;) { switch (k) { case 1: x(); break out; case 2: x(); break; } }',
    },
    {
      name: 'a guarded else-if matching a non-adjacent branch (merging would reorder the guards)',
      code: `while (i < n || j < m) {
  const s = a[i];
  const d = b[j];
  if (!s) {
    destOnly.push(d);
    j++;
  } else if (!d) {
    srcOnly.push(s);
    i++;
  } else if (s.key > d.key) {
    destOnly.push(d);
    j++;
  }
}`,
    },
  ],
  invalid: [
    {
      name: 'an else-if matching the branch directly above it',
      code: 'if (!s) { dest(d); j++; } else if (!d) { src(s); i++; } else if (s.key < d.key) { src(s); i++; }',
      errors: [{ messageId: 'duplicateBranch', column: 81 }],
    },
    {
      name: 'two if branches with the same body',
      code: 'if (a) { log(); save(); } else if (b) { log(); save(); }',
      errors: [
        {
          messageId: 'duplicateBranch',
          data: { kind: 'branch', line: 1 },
          column: 39,
        },
      ],
    },
    {
      name: 'the else repeats an earlier branch',
      code: `if (a) {
  log();
  save();
} else if (b) {
  drop();
  close();
} else {
  log();
  save();
}`,
      errors: [{ messageId: 'duplicateBranch', line: 7 }],
    },
    {
      name: 'two cases with the same body',
      code: 'switch (k) { case 1: log(); save(); break; case 2: drop(); break; case 3: log(); save(); break; }',
      errors: [
        { messageId: 'duplicateBranch', data: { kind: 'case', line: 1 } },
      ],
    },
    {
      name: 'a case body in braces',
      code: 'switch (k) { case 1: { log(); save(); break; } case 2: { log(); save(); } case 3: z(); }',
      errors: [{ messageId: 'duplicateBranch' }],
    },
  ],
});
