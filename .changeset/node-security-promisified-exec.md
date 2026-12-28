---
'eslint-plugin-node-security': patch
---

fix(node-security): follow a promisified `exec` to `child_process`

`no-shell-injection` and `detect-child-process` now report a command run through `promisify(exec)`, `util.promisify(require('child_process').exec)` or `util.promisify(cp.exec)`, as they already did for a direct `exec`. `promisify(execFile)` with an argument array stays unreported.
