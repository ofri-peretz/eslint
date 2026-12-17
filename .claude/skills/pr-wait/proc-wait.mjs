#!/usr/bin/env node
// Is this process making progress, or stalled? Kills nothing: it prints the `kill -TERM` for you to decide.
// exit 0 exited · 1 stalled · 2 progressing · 3 error
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** ps `time`/`etime`: [[dd-]hh:]mm:ss[.cc] -> seconds. */
export const secs = (s) => {
  const [d, t] = s.includes('-') ? s.split('-') : [0, s];
  return +d * 86400 + t.split(':').reduce((a, p) => a * 60 + +p, 0);
};

/** The live tree under pid; if pid is gone, its orphans: remembered children or members of its process group. */
export function snapshot(pid, known = []) {
  const rows = execFileSync(
    'ps',
    ['-axo', 'pid=,ppid=,pgid=,time=,etime=,command='],
    { encoding: 'utf8' },
  )
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [p, pp, pg, cpu, el, ...cmd] = l.trim().split(/\s+/);
      return {
        pid: +p,
        ppid: +pp,
        pgid: +pg,
        cpu: secs(cpu),
        elapsed: secs(el),
        cmd: cmd.join(' '),
      };
    })
    .filter(
      (r) =>
        r.pid !== process.pid &&
        !(r.ppid === process.pid && r.cmd.includes('ps -axo pid=')),
    ); // not us, not our own `ps`
  const root = rows.find((r) => r.pid === pid);
  if (!root)
    // ponytail: remembered pids can be reused by an unrelated process; the process-group match is the sturdier signal
    return {
      alive: false,
      nodes: rows.filter((r) => known.includes(r.pid) || r.pgid === pid),
    };
  const nodes = [root];
  for (const n of nodes) nodes.push(...rows.filter((r) => r.ppid === n.pid));
  return { alive: true, nodes };
}

const fmt = (s) =>
  s >= 3600
    ? `${Math.floor(s / 3600)}h${Math.floor((s % 3600) / 60)}m`
    : `${Math.floor(s / 60)}m${Math.round(s % 60)}s`;
const tree = (nodes) => [
  'pid ppid cpu elapsed command  (* = no CPU progress since last look)',
  ...nodes.map(
    (n) =>
      `${n.moved ? ' ' : '*'}${n.pid} ${n.ppid} ${fmt(n.cpu)} ${fmt(n.elapsed)} ${n.cmd.slice(0, 100)}`,
  ),
];
const kills = (nodes) => {
  const idle = nodes.filter((n) => !n.moved);
  const leaves = idle.filter((n) => !idle.some((m) => m.ppid === n.pid));
  return [
    'kill only what you own; leaf candidates:',
    ...(leaves.length ? leaves : idle).map((n) => `kill -TERM ${n.pid}`),
  ];
};

/** st = {cpu:{pid:secs}, last, known:[pid], start} lives between looks (a file in the CLI). Mutated. */
export function assess(
  pid,
  snap,
  st,
  { now = Date.now(), stallMs = 300000, maxMs = 1200000 } = {},
) {
  const nodes = snap.nodes;
  if (!snap.alive && !nodes.length)
    return { code: 0, lines: ['exited (exit code unknown: not our child)'] };
  const start = snap.alive
    ? Math.round((now - nodes[0].elapsed * 1000) / 10000)
    : st.start;
  if (st.start && start && Math.abs(st.start - start) > 1)
    Object.assign(st, { cpu: {}, last: undefined, known: [] }); // pid reused
  st.start = start;
  st.cpu ??= {};
  st.known = [...new Set([...(st.known ?? []), ...nodes.map((n) => n.pid)])];
  for (const n of nodes) {
    n.moved = n.cpu > (st.cpu[n.pid] ?? -1);
    st.cpu[n.pid] = n.cpu;
  }
  if (nodes.some((n) => n.moved) || st.last === undefined) st.last = now;
  const why = [];
  if (!snap.alive)
    why.push(
      `parent ${pid} exited but ${nodes.length} child process(es) are still alive`,
    );
  else if (nodes[0].elapsed * 1000 > maxMs)
    why.push(
      `wall-clock ${fmt(nodes[0].elapsed)} is over the ${fmt(maxMs / 1000)} limit`,
    );
  if (snap.alive && now - st.last > stallMs)
    why.push(
      `no CPU progress in the whole tree for ${fmt((now - st.last) / 1000)} (limit ${fmt(stallMs / 1000)})`,
    );
  if (!why.length) return { code: 2, lines: ['progressing:', ...tree(nodes)] };
  return {
    code: 1,
    lines: [`stalled: ${why.join('; ')}`, ...tree(nodes), ...kills(nodes)],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const opt = (k, d) => (a.includes(k) ? +a[a.indexOf(k) + 1] : d);
  const pid = +a.find(
    (x, i) => !x.startsWith('--') && !a[i - 1]?.startsWith('--'),
  );
  if (!pid) {
    console.error(
      'usage: proc-wait.mjs <pid> [--stall-min 5] [--max-min 20] [--watch]',
    );
    process.exit(3);
  }
  const cfg = {
    stallMs: opt('--stall-min', 5) * 60000,
    maxMs: opt('--max-min', 20) * 60000,
  };
  const file = join(tmpdir(), `proc-wait-${pid}.json`);
  let st = {};
  try {
    st = JSON.parse(readFileSync(file, 'utf8'));
  } catch {}
  const once = () => {
    const r = assess(pid, snapshot(pid, st.known), st, cfg);
    if (r.code === 0) rmSync(file, { force: true });
    else writeFileSync(file, JSON.stringify(st));
    return r;
  };
  try {
    if (!a.includes('--watch')) {
      const r = once();
      console.log(r.lines.join('\n'));
      process.exit(r.code);
    }
    // Same cadence as pr-wait: 1 min for the first 10 min, then 5. Returns on the first result that isn't "progressing".
    const t0 = Date.now();
    for (;;) {
      const r = once();
      if (r.code !== 2) {
        console.log(r.lines.join('\n'));
        process.exit(r.code);
      }
      await new Promise((res) =>
        setTimeout(res, (Date.now() - t0 < 600000 ? 60 : 300) * 1000),
      );
    }
  } catch (e) {
    console.error(String(e.message ?? e));
    process.exit(3);
  }
}
