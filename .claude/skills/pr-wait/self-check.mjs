// node self-check.mjs : each fixture must give its expected exit code. Non-zero if any is wrong.
import { assess } from './pr-wait.mjs';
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
process.exit(bad ? 1 : 0);
