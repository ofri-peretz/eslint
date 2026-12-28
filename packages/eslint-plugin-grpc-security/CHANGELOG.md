# eslint-plugin-grpc-security

All notable changes to `eslint-plugin-grpc-security` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 1.0.2

### Patch Changes

- **🐛 Fix** — named imports work again on Node before 24.15

  `import { noAlgorithmNone } from 'eslint-plugin-jwt-security'` failed on Node 20, 22 and 24.0 to 24.14, because the build defined the lazy rule exports in a form those versions cannot detect. The default import and `require` were not affected.

## 1.0.1

### Patch Changes

- **⚡ Performance** — rules load on first use in every plugin, and `plugin.rules[id]` reads cost ~6 ns instead of ~310 ns

  The nine plugins that re-export rules by name (`import { noAlgorithmNone } from 'eslint-plugin-jwt-security'`)
  used to load every rule module on `require`. Those named exports now load the rule the first time they are
  read, the same as `plugin.rules`. The names and values are unchanged, for `require` and for ESM named imports.

  In devkit, `withCanonicalDocsUrls` now replaces each lazy rule getter with the rule itself after the first
  read. Before this, every `plugin.rules[id]` read went through the getter and a `require` cache lookup, in all
  plugins.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.7`

## 1.0.0

### Major Changes

- **💥 Breaking** — 1.0.0, the rule set and its options are stable

  No rule or option changes from 0.5.0. From 1.0.0, renaming or removing a rule, moving a rule into `recommended`, or changing an option's default is a major release. The eight rules are `no-credential-metadata-logging`, `no-error-detail-leak`, `no-identity-from-metadata`, `no-insecure-channel-credentials`, `no-insecure-server-credentials`, `no-unbounded-message-size`, `no-unguarded-reflection` and `require-call-deadline`.

  ## Migration

  Nothing to change: the rules, options and configs are the same as 0.5.0. Bump the range.

  ```diff
  - "eslint-plugin-grpc-security": "^0.5.0"
  + "eslint-plugin-grpc-security": "^1.0.0"
  ```

### Patch Changes

- **🐛 Fix** — stop `no-identity-from-metadata` from crashing on an ambient `declare function`

  The rule's value-following helper, `functionOf`, resolved a `FunctionName` scope definition
  straight into a `FunctionNode` without checking that the node actually had a body. A TypeScript
  ambient signature (`declare function f(...): T;`) is also a `FunctionName` definition, but its
  AST node has no `body` — following it into `returnsOf` read `.type` off `undefined` and crashed
  the linter instead of reporting nothing.

  `functionOf` now validates the node with the existing `isFunction` guard before returning it, the
  same check already applied to the sibling `Variable`-definition branch.

## 0.5.0

### Minor Changes

- **✨ Feature** — `no-credential-metadata-logging` and `require-call-deadline`

  `no-credential-metadata-logging` (in `recommended`) reports a `console` or logging-library call that receives gRPC metadata, its `getMap()` / `toJSON()`, or the value of an `authorization`, `cookie` or API-key header. `require-call-deadline` (`strict` only) reports a gRPC client call with no `deadline` in its options, and stays silent wherever an options object it cannot read might carry one.

### Patch Changes

- **🐛 Fix** — Fix a `RangeError: Maximum call stack size exceeded` on very large files. `node-security/no-timing-unsafe-compare` walked the AST with `stack.push(...value)`, and `Program.tokens` holds one entry per token, so a file of tens of thousands of lines passed more arguments than the engine allows and aborted the whole ESLint run. Every other `push(...array)` and `Math.max(...array)` on an array that grows with the source (`import-next/exports-last`, `lambda-security/no-error-swallowing`, and the walkers in `node-security`, `secure-coding`, `grpc-security`, `express-security`, `jwt-security`, `nestjs-security`, `react-features` and the devkit) now loops instead. `secure-coding/no-sensitive-data-exposure` also stops reporting a name ending in `ref` (`${tokenRef}` names the environment variable that holds a token, it is not the token).
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.3`

## 0.4.0

### Minor Changes

- **✨ Feature** — `no-insecure-server-credentials` and `no-insecure-channel-credentials`

  Plaintext gRPC is reported only where the file proves the risk, never by host name. `no-insecure-server-credentials` reports `ServerCredentials.createInsecure()` bound to `0.0.0.0`, `[::]` or a bare port, and stays silent on loopback, unix sockets and configured hosts. `no-insecure-channel-credentials` reports a `credentials.createInsecure()` channel when a call on it sends `Metadata` carrying an `authorization`, `cookie` or API-key header, or a `Bearer` value. Both are in `recommended`.

## 0.3.0

### Minor Changes

- **✨ Feature** — `no-unbounded-message-size` and `no-error-detail-leak`

  `no-unbounded-message-size` reports `grpc.max_receive_message_length` or `grpc.max_send_message_length` set to `-1` (no limit) or above 100 MiB, so one message cannot make the server allocate without bound. `no-error-detail-leak` reports a gRPC status whose `details` are built from a caught error's stack or message, which would otherwise reach the client. Both are in `recommended`.

## 0.2.0

### Minor Changes

- **✨ Feature** — `no-identity-from-metadata` reports a gRPC caller identity read from client-settable metadata

  gRPC metadata is HTTP/2 headers, and the client sets every one of them. A backend that takes "who is calling" from a header a gateway is supposed to set (`x-authenticated-user`) trusts the client as soon as the backend is reachable another way. The rule reports a read of a handler's `call.metadata` whose value reaches an equality check against a per-request record (`acc.owner !== user`). Resolving the header through a server-side lookup or a verifier first keeps it silent. It decides from the flow, never from the header's name, and is in `recommended`.

## 0.1.0

### Minor Changes

- **✨ Feature** — **✨ New**: `eslint-plugin-grpc-security`, starting with `no-unguarded-reflection`.

  gRPC server reflection tells any client, without credentials, which services and methods a listener serves. Registered unconditionally, it ships to production, and `grpcurl -plaintext host:port list` names every service on the server, including the internal ones nobody was supposed to know about. The rule reports `new ReflectionService(def).addToServer(server)` from `@grpc/reflection` and `addReflection(server, …)` from `grpc-server-reflection` when no branch stands between the registration and the program running. It is silent once any branch decides it: an `if` on `process.env.NODE_ENV`, a config flag, or an earlier `return`.

  The devkit registers `plugin-grpc-security` in `PLUGIN_DOCS_CATEGORY`, so the rule ships with a working docs URL.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.1`
