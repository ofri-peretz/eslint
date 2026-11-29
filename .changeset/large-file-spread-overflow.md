---
'@interlace/eslint-devkit': patch
'eslint-plugin-node-security': patch
'eslint-plugin-secure-coding': patch
'eslint-plugin-import-next': patch
'eslint-plugin-lambda-security': patch
'eslint-plugin-grpc-security': patch
'eslint-plugin-express-security': patch
'eslint-plugin-jwt-security': patch
'eslint-plugin-nestjs-security': patch
'eslint-plugin-react-features': patch
---

Fix a `RangeError: Maximum call stack size exceeded` on very large files. `node-security/no-timing-unsafe-compare` walked the AST with `stack.push(...value)`, and `Program.tokens` holds one entry per token, so a file of tens of thousands of lines passed more arguments than the engine allows and aborted the whole ESLint run. Every other `push(...array)` and `Math.max(...array)` on an array that grows with the source (`import-next/exports-last`, `lambda-security/no-error-swallowing`, and the walkers in `node-security`, `secure-coding`, `grpc-security`, `express-security`, `jwt-security`, `nestjs-security`, `react-features` and the devkit) now loops instead. `secure-coding/no-sensitive-data-exposure` also stops reporting a name ending in `ref` (`${tokenRef}` names the environment variable that holds a token, it is not the token).
