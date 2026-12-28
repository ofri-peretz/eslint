# oxlint-plugin-grpc-security

All notable changes to `oxlint-plugin-grpc-security` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 1.0.2

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@1.0.2`

## 1.0.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@1.0.1`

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

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@1.0.0`

## 0.5.0

### Minor Changes

- **✨ Feature** — `no-credential-metadata-logging` and `require-call-deadline`

  `no-credential-metadata-logging` (in `recommended`) reports a `console` or logging-library call that receives gRPC metadata, its `getMap()` / `toJSON()`, or the value of an `authorization`, `cookie` or API-key header. `require-call-deadline` (`strict` only) reports a gRPC client call with no `deadline` in its options, and stays silent wherever an options object it cannot read might carry one.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@0.5.0`

## 0.4.0

### Minor Changes

- **✨ Feature** — `no-insecure-server-credentials` and `no-insecure-channel-credentials`

  Plaintext gRPC is reported only where the file proves the risk, never by host name. `no-insecure-server-credentials` reports `ServerCredentials.createInsecure()` bound to `0.0.0.0`, `[::]` or a bare port, and stays silent on loopback, unix sockets and configured hosts. `no-insecure-channel-credentials` reports a `credentials.createInsecure()` channel when a call on it sends `Metadata` carrying an `authorization`, `cookie` or API-key header, or a `Bearer` value. Both are in `recommended`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@0.4.0`

## 0.3.0

### Minor Changes

- **✨ Feature** — `no-unbounded-message-size` and `no-error-detail-leak`

  `no-unbounded-message-size` reports `grpc.max_receive_message_length` or `grpc.max_send_message_length` set to `-1` (no limit) or above 100 MiB, so one message cannot make the server allocate without bound. `no-error-detail-leak` reports a gRPC status whose `details` are built from a caught error's stack or message, which would otherwise reach the client. Both are in `recommended`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@0.3.0`

## 0.2.0

### Minor Changes

- **✨ Feature** — `no-identity-from-metadata` reports a gRPC caller identity read from client-settable metadata

  gRPC metadata is HTTP/2 headers, and the client sets every one of them. A backend that takes "who is calling" from a header a gateway is supposed to set (`x-authenticated-user`) trusts the client as soon as the backend is reachable another way. The rule reports a read of a handler's `call.metadata` whose value reaches an equality check against a per-request record (`acc.owner !== user`). Resolving the header through a server-side lookup or a verifier first keeps it silent. It decides from the flow, never from the header's name, and is in `recommended`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@0.2.0`

## 0.1.0

### Minor Changes

- **✨ Feature** — **✨ New**: `eslint-plugin-grpc-security`, starting with `no-unguarded-reflection`.

  gRPC server reflection tells any client, without credentials, which services and methods a listener serves. Registered unconditionally, it ships to production, and `grpcurl -plaintext host:port list` names every service on the server, including the internal ones nobody was supposed to know about. The rule reports `new ReflectionService(def).addToServer(server)` from `@grpc/reflection` and `addReflection(server, …)` from `grpc-server-reflection` when no branch stands between the registration and the program running. It is silent once any branch decides it: an `if` on `process.env.NODE_ENV`, a config flag, or an earlier `return`.

  The devkit registers `plugin-grpc-security` in `PLUGIN_DOCS_CATEGORY`, so the rule ships with a working docs URL.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-grpc-security@0.1.0`
