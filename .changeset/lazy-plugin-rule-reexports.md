---
'@interlace/eslint-devkit': patch
'eslint-plugin-anthropic-security': patch
'eslint-plugin-gemini-security': patch
'eslint-plugin-openai-security': patch
'eslint-plugin-cli-floor': patch
'eslint-plugin-grpc-security': patch
'eslint-plugin-jwt-security': patch
'eslint-plugin-mcp-sdk-security': patch
'eslint-plugin-supabase-security': patch
'eslint-plugin-vercel-ai-security': patch
---

perf: rules load on first use in every plugin, and `plugin.rules[id]` reads cost ~6 ns instead of ~310 ns

The nine plugins that re-export rules by name (`import { noAlgorithmNone } from 'eslint-plugin-jwt-security'`)
used to load every rule module on `require`. Those named exports now load the rule the first time they are
read, the same as `plugin.rules`. The names and values are unchanged, for `require` and for ESM named imports.

In devkit, `withCanonicalDocsUrls` now replaces each lazy rule getter with the rule itself after the first
read. Before this, every `plugin.rules[id]` read went through the getter and a `require` cache lookup, in all
plugins.
