// node self-check.mjs : each fixture must give its expected exit code. Non-zero if any is wrong.
import { spawn } from 'node:child_process';
import { assess } from './pr-wait.mjs';
import { assess as procAssess, snapshot } from './proc-wait.mjs';
const now = Date.parse('2026-12-16T12:00:00Z');
const ago = (m) => new Date(now - m * 60000).toISOString();
const run = (name, status, conclusion, m) => ({
  __typename: 'CheckRun',
  name,
  workflowName: name,
  status,
  conclusion,
  startedAt: ago(m),
  detailsUrl: `https://x/${name}`,
});
const pr = (o) => ({
  state: 'OPEN',
  mergeable: 'MERGEABLE',
  mergeStateStatus: 'CLEAN',
  statusCheckRollup: [],
  ...o,
});
const cases = [
  [
    'green',
    pr({ statusCheckRollup: [run('a', 'COMPLETED', 'SUCCESS', 5)] }),
    0,
  ],
  ['merged', pr({ state: 'MERGED' }), 0],
  ['DIRTY', pr({ mergeable: 'CONFLICTING', mergeStateStatus: 'DIRTY' }), 1],
  ['BEHIND', pr({ mergeStateStatus: 'BEHIND' }), 1],
  [
    'failing',
    pr({
      statusCheckRollup: [
        run('a', 'COMPLETED', 'FAILURE', 5),
        run('b', 'IN_PROGRESS', null, 2),
      ],
    }),
    1,
  ],
  ['stuck', pr({ statusCheckRollup: [run('a', 'QUEUED', null, 45)] }), 1],
  [
    'pending',
    pr({
      mergeStateStatus: 'BLOCKED',
      statusCheckRollup: [run('a', 'IN_PROGRESS', null, 10)],
    }),
    2,
  ],
  [
    'just pushed: old head failed',
    pr({
      headRefOid: 'old1',
      statusCheckRollup: [run('a', 'COMPLETED', 'FAILURE', 5)],
    }),
    2,
    { sha: 'new2' },
  ],
  [
    'just pushed: no checks yet',
    pr({ headRefOid: 'new2' }),
    2,
    { sha: 'new2' },
  ],
  [
    'head matches: failing is judged',
    pr({
      headRefOid: 'new2',
      statusCheckRollup: [run('a', 'COMPLETED', 'FAILURE', 5)],
    }),
    1,
    { sha: 'new2' },
  ],
  [
    'per-workflow limit',
    pr({ statusCheckRollup: [run('slow', 'IN_PROGRESS', null, 45)] }),
    2,
    { stuck: { slow: 90 } },
  ],
];
let bad = 0;
for (const [name, p, want, o] of cases) {
  const got = assess(p, { now, ...o });
  if (got.code !== want) {
    bad++;
    console.error(`FAIL ${name}: want ${want} got ${got.code} (${got.lines})`);
  } else console.log(`ok   ${name} -> ${got.code}`);
}

// proc-wait: real processes, short windows. Everything spawned is killed in `finally`.
const spawned = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const node = (code, o) => {
  const c = spawn(process.execPath, ['-e', code], {
    stdio: ['ignore', 'pipe', 'ignore'],
    ...o,
  });
  spawned.push(c.pid);
  return c;
};
const cfg = { stallMs: 1500, maxMs: 1e9 };
const look = (pid, st, c = {}) =>
  procAssess(pid, snapshot(pid, st.known), st, { ...cfg, ...c });
async function until(pid, ms, c) {
  const st = {};
  for (let t = 0; t < ms; t += 300) {
    const r = look(pid, st, c);
    if (r.code !== 2) return r;
    await sleep(300);
  }
  return look(pid, st, c);
}
const check = (name, r, want, text) => {
  if (r.code !== want || (text && !r.lines[0].includes(text))) {
    bad++;
    console.error(
      `FAIL ${name}: want ${want}${text ? ` "${text}"` : ''} got ${r.code} (${r.lines[0]})`,
    );
  } else console.log(`ok   ${name} -> ${r.code}`);
};
try {
  check(
    'proc idle',
    await until(node('setInterval(()=>{},1e9)').pid, 8000),
    1,
    'no CPU progress',
  );
  check('proc busy', await until(node('for(;;);').pid, 3500), 2);
  const done = node('0');
  await new Promise((r) => done.on('exit', r));
  check('proc exited', look(done.pid, {}), 0);
  const busy = node('for(;;);');
  await sleep(2500);
  check(
    'proc wall-clock',
    look(busy.pid, {}, { maxMs: 1000 }),
    1,
    'wall-clock',
  );
  // parent starts an idle child, then exits and leaves it behind
  const parent = node(
    "const c=require('child_process').spawn(process.execPath,['-e','setInterval(()=>{},1e9)'],{stdio:'ignore'});console.log(c.pid);setTimeout(()=>process.exit(0),1200)",
    { detached: true },
  );
  spawned.push(+(await new Promise((r) => parent.stdout.once('data', r))));
  const st = {};
  look(parent.pid, st); // alive: the child is remembered
  await new Promise((r) => parent.on('exit', r));
  check('proc orphan', look(parent.pid, st), 1, 'exited but');
} finally {
  for (const p of spawned)
    for (const t of [-p, p])
      try {
        process.kill(t, 'SIGKILL');
      } catch {}
}
process.exit(bad ? 1 : 0);
