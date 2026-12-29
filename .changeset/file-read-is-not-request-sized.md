---
'eslint-plugin-secure-coding': patch
---

fix: `no-unlimited-resource-allocation` no longer reports a file read for its path

A request value in the path of `fs.readFile` or `fs.readFileSync` picks which file is read, not how big it is. `node-security/no-arbitrary-file-access` covers paths a request can steer. Writes, buffers, uploads and decompression are still reported.
