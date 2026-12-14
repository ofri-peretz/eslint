---
'eslint-plugin-express-security': minor
'oxlint-plugin-express-security': minor
---

Two rules from the sonarjs gap: `require-upload-size-limit` (multer, express-fileupload, busboy or formidable created with no per-file size cap, CWE-770) and `no-x-powered-by-header` (an Express app that never turns off `X-Powered-By`, CWE-200). Both are `warn` in `recommended` and on in `strict`.
