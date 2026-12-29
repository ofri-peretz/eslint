const { tag } = require('../../lib.cjs');

const WRITE = {
  Incr: (t) => `${t}++`,
  Compound: (t) => `${t} += 1`,
  SelfRef: (t) => `${t} = ${t} + 1`,
  Now: (t) => `${t} = Date.now()`,
  Random: (t) => `${t} = Math.random()`,
  Perf: (t) => `${t} = performance.now()`,
  Constant: (t) => `${t} = 1`,
  Itself: (t) => `${t} = ${t}`,
  FromProp: (t) => `${t} = props.total`,
};
const KIND = {
  Ref: ['const r = ref(0);', 'r.value'],
  Reactive: ['const r = reactive({ n: 0 });', 'r.n'],
  Plain: ['const r = { value: 0 };', 'r.value'],
};
const GUARD = {
  Open: (w) => `${w};`,
  IfGuard: (w) => `if (props.go) { ${w}; }`,
  Early: (w) => `if (!props.go) return; ${w};`,
  AndGuard: (w) => `props.go && (${w});`,
};
const HOOK = {
  OnUpdated: (b) => `onUpdated(() => { ${b} });`,
  Options: (b) => `export default { updated() { ${b} } };`,
  Defined: (b) => `export default defineComponent({ updated() { ${b} } });`,
  OnMounted: (b) => `onMounted(() => { ${b} });`,
  OtherOnUpdated: (b) => `onTableUpdated(() => { ${b} });`,
};
module.exports = {
  rule: 'no-unguarded-mutation-in-updated-hook',
  domain: 540, // 5 x 3 x 9 x 4
  traces: 4320,
  key: (s) =>
    ['hook', 'kind', 'write', 'guard']
      .map((k) => `${k}=${tag(s[k])}`)
      .join(' '),
  code: (s) => {
    const [decl, target] = KIND[tag(s.kind)];
    const body = GUARD[tag(s.guard)](WRITE[tag(s.write)](target));
    return `import { ref, reactive, onUpdated, onMounted, defineComponent } from 'vue';\nimport { onTableUpdated, props } from './table';\n${decl}\n${HOOK[tag(s.hook)](body)}\n`;
  },
};
