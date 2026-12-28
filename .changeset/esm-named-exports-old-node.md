---
'eslint-plugin-anthropic-security': patch
'eslint-plugin-gemini-security': patch
'eslint-plugin-grpc-security': patch
'eslint-plugin-import-next': patch
'eslint-plugin-jwt-security': patch
'eslint-plugin-mcp-sdk-security': patch
'eslint-plugin-openai-security': patch
'eslint-plugin-supabase-security': patch
'eslint-plugin-vercel-ai-security': patch
---

fix: named imports work again on Node before 24.15

`import { noAlgorithmNone } from 'eslint-plugin-jwt-security'` failed on Node 20, 22 and 24.0 to 24.14, because the build defined the lazy rule exports in a form those versions cannot detect. The default import and `require` were not affected.
