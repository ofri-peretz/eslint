---
'eslint-plugin-reliability': patch
---

Fix two false positives. `no-overwritten-element` no longer reports two different values written to a setter that acts on each (`el.style.display`, `location.hash`, and a canvas `fillStyle`/`strokeStyle` fallback). `no-always-zero-arithmetic` no longer reports `0 * k` when the same block also has `n * k`.
