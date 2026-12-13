---
'@interlace/eslint-devkit': patch
---

perf: the package root loads only the modules you use, and reading an export got faster. `require('@interlace/eslint-devkit')` used to load all 55 modules (~28 ms). Now each export loads its own module on first read and then becomes a plain value. A plugin using `createRule`, `AST_NODE_TYPES` and a few helpers loads 8 modules in ~5 ms. In rule hot paths, reading an export takes ~0.75 ns instead of ~11 ns, because the old barrel went through tsc's chain of getters. Exports, values and ESM named imports are unchanged.
