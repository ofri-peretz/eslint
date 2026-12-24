---
'eslint-plugin-modernization': patch
---

fix: `prefer-event-target` recognises a `createRequire` loader by its binding

`const load = createRequire(import.meta.url); const { EventEmitter } = load('events')` was reported only when the loader was named `require`.
