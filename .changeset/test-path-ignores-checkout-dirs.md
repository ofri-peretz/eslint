---
'@interlace/eslint-devkit': patch
---

fix: test-file detection no longer treats every file as a test when the repo is checked out under a folder named like a test directory (`~/work/client-tests/app`, a worktree called `…-spec`). Only the directories below the working directory decide, so rules using `skipTestFiles` report again in such checkouts.
