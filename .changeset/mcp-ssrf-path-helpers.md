---
'eslint-plugin-mcp-sdk-security': patch
---

`no-ssrf-in-tool` no longer reports a request helper like ``fetch(`${API}${path}`)`` when every caller passes a path that starts with fixed text, such as `` `/leads/${id}` ``. A caller that passes a raw tool argument there is still reported, because `.evil.com` or `@evil.com` would change the host.
