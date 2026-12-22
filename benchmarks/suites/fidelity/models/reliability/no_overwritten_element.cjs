const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LINE = {
  Index: 'arr[i] = x;\n  arr[i] = y;',
  Prop: 'opts.mode = x;\n  opts.mode = y;',
  MapSet: "m.set('a', x);\n  m.set('a', y);",
  OtherIndex: 'arr[0] = x;\n  arr[1] = y;',
  Between: 'arr[i] = x;\n  use(arr);\n  arr[i] = y;',
  ReadsBack: 'arr[i] = x;\n  arr[i] = arr[i] + y;',
  CallKey: 'arr[next()] = x;\n  arr[next()] = y;',
  MovesIndex: 'arr[i] = i++;\n  arr[i] = y;',
  StyleToggle: "el.style.display = 'none';\n  el.style.display = 'block';",
  HashToggle: "location.hash = '-';\n  location.hash = 'x';",
  CanvasFallback: "ctx.fillStyle = '#000';\n  ctx.fillStyle = css;",
  StyleRepeat: "el.style.display = 'none';\n  el.style.display = 'none';",
  CanvasLiterals: "ctx.fillStyle = 'red';\n  ctx.fillStyle = 'blue';",
};

const PRELUDE = [
  'declare function next(): number;',
  'declare function use(v: unknown): void;',
  'declare const el: HTMLElement, ctx: CanvasRenderingContext2D, css: string;',
];

module.exports = {
  rule: 'no-overwritten-element',
  domain: 13,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    `${PRELUDE.join('\n')}\nexport function f(arr: number[], opts: { mode: number }, m: Map<string, number>, x: number, y: number) {\n  let i = 0;\n  ${LINE[tag(s.shape)]}\n  return i;\n}\n`,
};
