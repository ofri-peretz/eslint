---
'eslint-plugin-grpc-security': patch
---

fix(grpc-security): stop `no-identity-from-metadata` from crashing on an ambient `declare function`

The rule's value-following helper, `functionOf`, resolved a `FunctionName` scope definition
straight into a `FunctionNode` without checking that the node actually had a body. A TypeScript
ambient signature (`declare function f(...): T;`) is also a `FunctionName` definition, but its
AST node has no `body` — following it into `returnsOf` read `.type` off `undefined` and crashed
the linter instead of reporting nothing.

`functionOf` now validates the node with the existing `isFunction` guard before returning it, the
same check already applied to the sibling `Variable`-definition branch.
