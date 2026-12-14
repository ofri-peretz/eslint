---
'eslint-plugin-node-security': minor
'oxlint-plugin-node-security': minor
---

Five rules for Node core APIs, from the sonarjs gap: `no-permissive-file-mode` (group or other write bits on `fs` modes, CWE-732), `no-path-resolved-command` (`child_process` commands resolved through PATH, CWE-426), `no-short-key-size` (`generateKeyPair` below 2048 bits, CWE-326), `no-hardcoded-tmp-path` (fixed paths under `/tmp`, `/var/tmp` or `/dev/shm`, CWE-377) and `no-legacy-tls-version` (SSLv3, TLS 1.0 or 1.1 in `tls`, `https` and `http2` options, CWE-327). None is in `recommended`; all are in `strict`.
