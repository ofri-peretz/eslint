---
'eslint-plugin-secure-coding': minor
---

`no-hardcoded-credentials` now reports a seed phrase written as a literal into a wallet SDK's mnemonic importer (`ethers` `fromPhrase`/`fromMnemonic`, `viem/accounts` `mnemonicToAccount`, `tronweb` `fromMnemonic`). The callee is resolved to its module; same-named local functions are not reported.
