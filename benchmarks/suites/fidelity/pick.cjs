/**
 * Which models a pull request runs: the ones for the rules it changed.
 *
 * `node pick.cjs <base>` prints run.cjs filters, one per line:
 *   `<plugin>/<model>`  that model;
 *   `<plugin>/`         no model, only "every exported rule has a model".
 *
 * Shared code (the devkit, a plugin's helpers) can move any rule.
 * The nightly run covers it, with every model of every plugin; to run them all
 * on a branch, dispatch fidelity.yml on it. A change to this harness or its
 * workflow runs one small plugin, to show they still work.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

/** @param {string[]} files changed paths @param {(id: string) => boolean} hasModel */
function pick(files, hasModel) {
  const out = new Set();
  for (const file of files) {
    if (
      /^(benchmarks\/suites\/fidelity\/[^/]+\.cjs|\.github\/workflows\/fidelity\.yml)$/.test(
        file,
      )
    )
      out.add('sqlite-security');
    const model = file.match(
      /^benchmarks\/suites\/fidelity\/models\/([^/]+)\/([^/]+)\.(?:cjs|qnt)$/,
    );
    if (model) {
      out.add(`${model[1]}/`);
      if (hasModel(`${model[1]}/${model[2]}`))
        out.add(`${model[1]}/${model[2]}`);
      continue;
    }
    const plugin = file.match(/^packages\/eslint-plugin-([^/]+)\/(.+)$/);
    if (!plugin || plugin[2].startsWith('docs/')) continue;
    const [, short, rest] = plugin;
    out.add(`${short}/`);
    // A rule is `rules/**/<name>.ts` or a folder `rules/**/<name>/`.
    for (const part of rest.match(/^src\/rules\/(.+)$/)?.[1].split('/') ?? []) {
      const name = part
        .replace(/(\.(test|spec))?\.ts$/, '')
        .replaceAll('-', '_');
      // `export` is a reserved word in Quint, so its model is `export_rule`.
      for (const id of [`${short}/${name}`, `${short}/${name}_rule`])
        if (hasModel(id)) out.add(id);
    }
  }
  return [...out].sort();
}

module.exports = { pick };

if (require.main === module) {
  const files = execFileSync(
    'git',
    ['diff', '--name-only', `${process.argv[2]}...HEAD`],
    { encoding: 'utf8' },
  );
  const models = path.join(__dirname, 'models');
  const ids = pick(files.split('\n').filter(Boolean), (id) =>
    fs.existsSync(path.join(models, `${id}.cjs`)),
  ).filter((id) => fs.existsSync(path.join(models, id.split('/')[0])));
  if (ids.length) console.log(ids.join('\n'));
}
