#!/usr/bin/env node
// Is this PR blocked, or legitimately waiting? One `gh pr view` per tick.
// exit 0 green/merged · 1 action needed · 2 waiting legitimately · 3 error
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FIELDS =
  'number,url,state,isDraft,mergeable,mergeStateStatus,headRefOid,statusCheckRollup';
const PENDING = new Set([
  'QUEUED',
  'IN_PROGRESS',
  'WAITING',
  'PENDING',
  'REQUESTED',
]);
const BAD = new Set([
  'FAILURE',
  'TIMED_OUT',
  'ERROR',
  'STARTUP_FAILURE',
  'ACTION_REQUIRED',
]);
const min = (ms) => Math.round(ms / 60000);

/** stuck: "workflow=minutes,..." overrides the default per workflow (or check) name. */
export function assess(
  pr,
  { now = Date.now(), stuckMin = 30, stuck = {}, sha } = {},
) {
  if (pr.state === 'MERGED') return { code: 0, lines: ['merged'] };
  if (pr.state === 'CLOSED')
    return { code: 1, lines: ['PR is closed, not merged'] };
  // Just pushed: GitHub still shows the old head's checks (or none). Judge only our commit.
  if (
    sha &&
    (!pr.headRefOid ||
      (!pr.headRefOid.startsWith(sha) && !sha.startsWith(pr.headRefOid)) ||
      !pr.statusCheckRollup?.length)
  )
    return { code: 2, lines: [`waiting for CI to pick up ${sha.slice(0, 9)}`] };
  const act = [];
  if (pr.mergeStateStatus === 'DIRTY' || pr.mergeable === 'CONFLICTING')
    act.push(
      'merge conflicts: merge origin/main into the branch, resolve, push',
    );
  if (pr.mergeStateStatus === 'BEHIND')
    act.push(
      'behind base: merge origin/main into the branch (gh pr update-branch)',
    );
  const wait = [];
  let green = 0;
  for (const c of pr.statusCheckRollup ?? []) {
    const name = c.name ?? c.context;
    const url = c.detailsUrl ?? c.targetUrl ?? '';
    const state = c.status ?? c.state; // CheckRun.status | StatusContext.state
    if (c.__typename === 'StatusContext' || c.context) {
      if (state === 'PENDING' || state === 'EXPECTED')
        wait.push(`${name} pending`);
      else if (BAD.has(state)) act.push(`failing: ${name} ${url}`);
      else green++;
      continue;
    }
    if (c.status === 'COMPLETED') {
      if (BAD.has(c.conclusion)) act.push(`failing: ${name} ${url}`);
      else if (c.conclusion === 'CANCELLED')
        act.push(`cancelled: ${name} ${url} (re-run if not superseded)`);
      else green++;
    } else if (PENDING.has(state)) {
      const since = Date.parse(c.startedAt || '') || now;
      const age = now - since;
      const limit = stuck[c.workflowName] ?? stuck[name] ?? stuckMin;
      if (age > limit * 60000)
        act.push(
          `stuck: ${name} ${state.toLowerCase()} ${min(age)}m > ${limit}m ${url} (gh run rerun/cancel)`,
        );
      else wait.push(`${name} ${state.toLowerCase()} ${min(age)}m`);
    }
  }
  if (act.length) return { code: 1, lines: act };
  if (wait.length)
    return { code: 2, lines: ['waiting legitimately:', ...wait] };
  if (pr.mergeStateStatus === 'BLOCKED')
    return {
      code: 2,
      lines: [
        'waiting legitimately: blocked by review/branch protection, no failing checks',
      ],
    };
  return { code: 0, lines: [`all green (${green} checks)`] };
}

const fetchPR = (target) =>
  JSON.parse(
    execFileSync(
      'gh',
      ['pr', 'view', ...(target ? [target] : []), '--json', FIELDS],
      { encoding: 'utf8' },
    ),
  );

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const opt = (k) => (a.includes(k) ? a[a.indexOf(k) + 1] : undefined);
  const target = a.find(
    (x, i) => !x.startsWith('--') && !a[i - 1]?.startsWith('--'),
  );
  const stuck = Object.fromEntries(
    (opt('--stuck') ?? '')
      .split(',')
      .filter(Boolean)
      .map((p) => p.split('='))
      .map(([k, v]) => [k, +v]),
  );
  // ponytail: default to local HEAD only when the PR is the current branch's (no explicit target)
  const sha =
    opt('--sha') ??
    (target
      ? undefined
      : execFileSync('git', ['rev-parse', 'HEAD'], {
          encoding: 'utf8',
        }).trim());
  const cfg = { sha, stuckMin: +(opt('--stuck-min') ?? 30), stuck };
  const once = () => {
    const pr = opt('--fixture')
      ? JSON.parse(readFileSync(opt('--fixture'), 'utf8'))
      : fetchPR(target);
    return assess(pr, {
      ...cfg,
      now: opt('--now') ? Date.parse(opt('--now')) : Date.now(),
    });
  };
  try {
    if (!a.includes('--watch')) {
      const r = once();
      console.log(r.lines.join('\n'));
      process.exit(r.code);
    }
    // Long poll: 1 min for the first 10 min, then 5. Prints only on change; returns on first non-waiting verdict.
    const t0 = Date.now();
    let last = '';
    for (;;) {
      const r = once();
      const out = r.lines.join('\n');
      if (r.code !== 2) {
        console.log(out);
        process.exit(r.code);
      }
      if (out.replace(/\d+m/g, '') !== last) console.log(out);
      last = out.replace(/\d+m/g, '');
      await new Promise((res) =>
        setTimeout(res, (Date.now() - t0 < 600000 ? 60 : 300) * 1000),
      );
    }
  } catch (e) {
    console.error(String(e.message ?? e));
    process.exit(3);
  }
}
