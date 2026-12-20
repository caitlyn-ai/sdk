// The parts of scripts/app-sdk-ref.mjs that only read and decide: which SDK changes reach the app, what the SDK
// commits between two pins are, the merge request's description, and whether it may merge itself. No git, no
// network, so scripts/app-sdk-ref.test.mjs tests them directly.

/** The branch of the app the job writes, and the one merge request it keeps open from it. */
export const BRANCH = 'sdk-ref/main';

/**
 * SDK paths that can't change what the app builds. The app builds its TypeScript SDK from its own model with this
 * repository's generators, runtime and scripts (scripts/dev-sdk.sh), so the SDK's docs, examples, the CLI, the
 * TypeScript tests, the other languages' generated code, the model snapshot (model:main's copy of a model the app
 * already has), the conformance harness and the release notes don't. model/model.lock.json is the one file under
 * model/ the app's build reads: its stampNext and version decide the "Since" release the app's SDK names for what is
 * new, so `lockStampChanged` counts it when either changes. Anything else counts: a path added later is taken to
 * matter until it is listed here, so a new input costs a needless bump, never a missed one.
 */
export const EXCLUDED = [
  /^docs\//,
  /^examples\//,
  /^go\//,
  /^python\//,
  /^rust\//,
  /^model\//,
  /^cli\//,
  /^typescript\/test\//,
  /^conformance\//,
  /^changes\//,
  /^CHANGELOG\.md$/,
  /^VERSION$/,
  /^README\.md$/,
];

/** The SDK paths, of those a range changed, that can change what the app builds. */
export function relevantPaths(paths) {
  return paths.filter((path) => !EXCLUDED.some((pattern) => pattern.test(path)));
}

/** Whether the lock's fields the app's build reads (scripts/prepare-model.mjs --dev) differ between two locks. */
export function lockStampChanged(before, after) {
  return before?.stampNext !== after?.stampNext || before?.version !== after?.version;
}

/** What the app's merge request may change and still merge itself: only sdk.ref. */
export function mayMergeItself(paths) {
  return paths.length === 1 && paths[0] === 'sdk.ref';
}

const MODEL_COMMIT = /^(feat|docs|fix)\(model\): /;
const RELEASE_COMMIT = /^chore\(release\): /;
const BREAKING_TITLE = /^[a-z]+(\([^)]*\))?!: /;
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE: /m;
const MERGE_REQUEST = /See merge request [\w./-]+!(\d+)/;

/**
 * The SDK changes between two pins, from `git log --first-parent --format=%H%x1f%P%x1f%s%x1f%b%x1e`: a merge to main
 * is one SDK merge request (its title is the first line of its body, its number from "See merge request"),
 * model:main's commits are counted, release commits named, and any other commit on main listed by its subject.
 */
export function parseCommits(log) {
  const result = { mergeRequests: [], modelUpdates: 0, releases: [], direct: [] };
  for (const record of log.split('\x1e')) {
    const trimmed = record.replace(/^\n/, '');
    if (!trimmed.trim()) continue;
    const [sha, parents, subject, body = ''] = trimmed.split('\x1f');
    const isMerge = parents.trim().split(/\s+/).length > 1;
    if (isMerge) {
      const lines = body.split('\n').map((line) => line.trim());
      const title = lines.find((line) => line && !line.startsWith('See merge request') && !/^(Closes|Fixes|Related)\b/.test(line)) ?? subject;
      const iid = body.match(MERGE_REQUEST)?.[1];
      const breaking = BREAKING_TITLE.test(title) || BREAKING_FOOTER.test(body);
      result.mergeRequests.push({ sha, iid: iid ? Number(iid) : undefined, title, breaking });
    } else if (MODEL_COMMIT.test(subject)) result.modelUpdates++;
    else if (RELEASE_COMMIT.test(subject)) result.releases.push(subject.replace(RELEASE_COMMIT, ''));
    else result.direct.push({ sha, title: subject, breaking: BREAKING_TITLE.test(subject) || BREAKING_FOOTER.test(body) });
  }
  return result;
}

/**
 * The package.json fields that decide what pnpm resolves and records for the SDK's packages: a change to any of them
 * can change the app's lockfile. Objects are compared entry by entry, so the description can name each one; anything
 * else (os, cpu, a string bin) as a whole.
 */
export const DEPENDENCY_FIELDS = ['dependencies', 'optionalDependencies', 'peerDependencies', 'peerDependenciesMeta', 'engines', 'os', 'cpu', 'bin'];
/** The one entry that differs by design: the SDK's own runtime, which the app lays out beside it (`file:../sdk-core`). */
const SKIPPED = { package: '@caitlyn-ai/sdk', field: 'dependencies', name: '@caitlyn-ai/sdk-core' };
const show = (value) => (value === undefined ? undefined : typeof value === 'string' ? value : JSON.stringify(value));
const isMap = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * What changed, between two pairs of the SDK's package.json files, in the fields that decide the app's lockfile. A
 * heuristic: the app installs packages it generates from its own model, not these committed files, so the app's own
 * pipeline (its frozen install and build) is the backstop.
 */
export function dependencyChanges(before, after) {
  const changes = [];
  for (const pkg of [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()) {
    for (const field of DEPENDENCY_FIELDS) {
      const was = before[pkg]?.[field];
      const now = after[pkg]?.[field];
      if (isMap(was) || isMap(now)) {
        const a = isMap(was) ? was : {};
        const b = isMap(now) ? now : {};
        if (!isMap(was) && was !== undefined) changes.push({ package: pkg, field, name: '', before: show(was), after: show(now) });
        if (!isMap(now) && now !== undefined) changes.push({ package: pkg, field, name: '', before: show(was), after: show(now) });
        for (const name of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
          if (pkg === SKIPPED.package && field === SKIPPED.field && name === SKIPPED.name) continue;
          if (show(a[name]) !== show(b[name])) changes.push({ package: pkg, field, name, before: show(a[name]), after: show(b[name]) });
        }
      } else if (show(was) !== show(now)) changes.push({ package: pkg, field, name: '', before: show(was), after: show(now) });
    }
  }
  return changes;
}

const short = (sha) => sha.slice(0, 8);
const LISTED = 60;

/**
 * The merge request's title and description.
 *
 * @param {object} o
 * @param {string} o.from        the commit app main pins
 * @param {string} o.to          the commit this merge request moves to
 * @param {string} o.date        today, as yyyy-mm-dd
 * @param {string} o.sdkUrl      the SDK project's web URL
 * @param {ReturnType<typeof parseCommits> | null} o.changes  null when the range could not be listed
 * @param {ReturnType<typeof dependencyChanges> | null} o.dependencies  null when the pinned commit's could not be read
 * @param {string[]} o.paths     what the merge request changes, against app main
 * @param {boolean} o.approves   whether the bot approves it (APP_SDK_REF_APPROVE)
 * @param {string} [o.pipelineUrl]
 */
export function buildMergeRequest({ from, to, date, sdkUrl, changes, dependencies, paths, approves, pipelineUrl }) {
  const title = `chore(sdk): build the app's SDK at SDK ${short(to)} (${date})`;
  const commit = (sha) => `[\`${short(sha)}\`](${sdkUrl}/-/commit/${sha})`;
  const mr = (item) => (item.iid ? `[sdk!${item.iid}](${sdkUrl}/-/merge_requests/${item.iid}) ${item.title}` : `${commit(item.sha)} ${item.title}`);

  const depsChanged = dependencies === null || dependencies.length > 0;
  // The app's sdk-ref:guard fails a pipeline on this branch for anyone's push but the bot's, so a person's change
  // (a lockfile, an app fix) goes in a merge request of their own, which sets sdk.ref itself. A person must then close
  // this one: the job closes it only when app main already pins the commit it runs for, which after their merge is
  // rare, since the next SDK merge that changes what the app builds moves it on instead
  const ownMr = `open a merge request of your own from app main that sets \`sdk.ref\` to \`${to}\``;
  const closeThis = 'Once yours has merged, close this one: the next SDK merge that changes what the app builds opens a fresh bump.';
  let status;
  if (depsChanged && mayMergeItself(paths)) {
    status =
      `${dependencies === null ? "The SDK's packages' dependencies could not be compared (below)" : "The SDK's packages changed their dependencies (below)"}, so the app's lockfile may need to change, and this job doesn't run pnpm. It does not merge itself. Run \`pnpm install\` with this \`sdk.ref\`: if the lockfile changes, ${ownMr} and commits the lockfile. ${closeThis} If the lockfile doesn't change, merge this one by hand.`;
  } else if (mayMergeItself(paths)) {
    status = approves
      ? 'It changes nothing but `sdk.ref`, so it joins the merge train by itself once its pipeline passes.'
      : 'It changes nothing but `sdk.ref`, so once a person approves it, it joins the merge train by itself when its pipeline passes.';
  } else {
    status = `It carries changes besides \`sdk.ref\`, which a person pushed to this branch, so it does not merge itself, and its \`sdk-ref:guard\` job fails. Move those changes, and a lockfile if the SDK's dependencies changed, to a merge request of your own from app main that sets \`sdk.ref\` to \`${to}\`. Then either revert them on this branch while this merge request is open: that push's pipeline fails too, and the next SDK merge that changes what the app builds updates the branch, and that pipeline is the bot's. Or close this one and delete the branch \`sdk-ref/main\`: the next SDK merge that changes what the app builds opens a fresh bump from app main.`;
  }

  const lines = [
    '## Change description',
    '',
    `Moves \`sdk.ref\` from ${commit(from)} to ${commit(to)}, SDK main ([compare](${sdkUrl}/-/compare/${from}...${to})).`,
    '',
    status,
    '',

    `If its pipeline fails, the SDK changes below are what it brings in, breaking ones first. Put the app fix in a merge request of your own from app main, with \`sdk.ref\` set to \`${to}\`, not on this branch: a pipeline on this branch for anyone's push but the bot's fails its \`sdk-ref:guard\` job. ${closeThis}`,
    '',
  ];

  if (!changes) {
    lines.push(`The SDK changes between the two commits could not be listed here: see the compare link above.`, '');
  } else {
    const items = [...changes.mergeRequests, ...changes.direct];
    const breaking = items.filter((item) => item.breaking);
    if (breaking.length) lines.push('### Breaking changes', '', ...breaking.map((item) => `- ${mr(item)}`), '');
    lines.push('### SDK changes', '');
    const rest = items.filter((item) => !item.breaking);
    for (const item of rest.slice(0, LISTED)) lines.push(`- ${mr(item)}`);
    if (rest.length > LISTED) lines.push(`- and ${rest.length - LISTED} more (see the compare link)`);
    if (changes.modelUpdates) lines.push(`- ${changes.modelUpdates} model update${changes.modelUpdates === 1 ? '' : 's'} from the app's own merges (the app already has these models)`);
    for (const release of changes.releases) lines.push(`- release ${release}`);
    if (!items.length && !changes.modelUpdates && !changes.releases.length) lines.push('- none listed');
    lines.push('');
  }

  lines.push('### Lockfile', '');
  const heuristic =
    "This compares the SDK's committed `package.json` files; the app installs packages it generates from its own model, so this is a guide, and the app's pipeline (its frozen install and build) is the check.";
  if (dependencies === null) lines.push("Not compared: the SDK at the commit app main pins could not be read. Check the SDK packages' dependencies, as above.");
  else if (!dependencies.length) lines.push(`No change to the SDK's packages' dependencies, engines, os, cpu or bin. ${heuristic}`);
  else {
    const cell = (value) => (value === undefined ? undefined : `\`${value.replaceAll('|', '\\|')}\``);
    lines.push(heuristic, '', '| Package | Field | Name | Before | After |', '| --- | --- | --- | --- | --- |');
    for (const d of dependencies) lines.push(`| ${d.package} | ${d.field} | ${d.name || '(whole)'} | ${cell(d.before) ?? '(none)'} | ${cell(d.after) ?? '(removed)'} |`);
  }
  lines.push(
    '',
    '### Threat model',
    '',
    "No. It moves the pinned SDK commit the app builds its client from, through each SDK merge request's own review. No entry point, trust boundary or access changes.",
    '',
    '### How to test',
    '',
    "- [ ] This merge request's pipeline: `build:sdk` at the new commit, the frozen installs, `lint:tsc` and the tests.",
    '',
    `Opened by the SDK's \`app:sdk-ref\` job${pipelineUrl ? ` ([pipeline](${pipelineUrl}))` : ''} for [SDK #53](${sdkUrl}/-/work_items/53).`,
    '',
    '- **Teamwork**: https://customd.teamwork.com/app/tasks/45064036',
  );
  return { title, description: lines.join('\n') };
}
