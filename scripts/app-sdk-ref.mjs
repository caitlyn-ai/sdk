// The app:sdk-ref job: after a merge to SDK main, opens one app merge request that moves the app's sdk.ref to that
// commit, or updates the one already open (SDK #53; CONTRIBUTING.md, "How an SDK change reaches the app").
//
//   node scripts/app-sdk-ref.mjs        in CI, on main, from this repository's root
//
// The app builds its TypeScript SDK from its own model with this repository's generators at the commit its sdk.ref
// pins. That pin stays: the app's pnpm-lock.yaml records the SDK packages' dependencies, and an SDK change can break
// the app's code, so each move is an app merge request whose pipeline proves it. This job makes those merge requests:
//
// 1. Only for SDK main's newest commit: when main has moved on since this pipeline started, the newer pipeline does it.
// 2. Only the merge request its own bot opened. An open merge request from sdk-ref/main that a person opened is left
//    alone (logged; nothing retitled, armed or closed). A leftover sdk-ref/main with no open merge request is deleted
//    first when its last commit is the bot's, and left alone, failing the job, when it is not.
// 3. Only when the SDK changed something that changes what the app builds (EXCLUDED in app-sdk-ref-lib.mjs lists what
//    doesn't), since the commit the open merge request pins, or app main when there is none.
// 4. No app code runs, and nothing from sdk-ref/main. This job runs on SDK main with every protected SDK variable, and
//    any app Developer can push that branch, so it runs only git and the GitLab API: no npm, no pnpm, no pnpmfile. On
//    the branch it merges app main in (never a rebase or a force push, so nothing a person pushed there is lost, though
//    the app's sdk-ref:guard fails a pipeline that carries it) and writes one file, sdk.ref, which must be a plain file
//    there (a symlink would make the write land anywhere this job can reach). A merge conflict in anything but sdk.ref
//    (the lockfile included: on the branch it is a person's) is left to a person: logged, one comment per branch head,
//    nothing changed, and the job passes, since SDK main shouldn't go red over an app branch.
// 5. It never touches the lockfile. As a guide, it compares the fields that decide it (dependencies, optional and
//    peer dependencies, engines, os, cpu, bin) in the SDK's two committed package.json files, at the commit app main
//    pins and at this one. The app installs packages it generates from its own model, not these files, so this is a
//    heuristic, and the app's pipeline (its frozen install and build) is the backstop. When they differ, the job
//    moves sdk.ref only, doesn't set auto-merge, and the description lists what changed and asks a person to put the
//    lockfile in a merge request of their own that sets sdk.ref, or else to merge it by hand.
// 6. The description lists the SDK merge requests the move brings in, breaking changes first.
// 7. When the merge request changes nothing but sdk.ref, it sets auto-merge, bound to the commit it pushed: once a
//    person approves it (or the bot does, with APP_SDK_REF_APPROVE "true" and the bot an approver in the app), it joins
//    the merge train when its pipeline passes. A push someone makes in between stops that: auto-merge is not set.
//    Otherwise (changed dependencies, a change a person pushed there, a Draft, a head that moved before auto-merge was
//    set (which the merge train answers with 409), a run that pushed nothing onto a person's change) it doesn't, and
//    cancels auto-merge it set before. Its status label says what the job's last run found: Status::Merge Review when
//    it set auto-merge, so the bump is ready for its approval, and Status::In Progress otherwise, including when the
//    run stops or fails with the merge request open (a missing or non-plain sdk.ref, a merge conflict, an sdk.ref
//    naming no SDK commit, a head that never shows, any error once the job knows its merge request is open (any
//    merge-train refusal other than 409 among them), a branch that moved before the job could close it, a person's
//    change left on a branch the job doesn't update). A person's change is anything besides sdk.ref since the branch
//    left app main, or a last commit whose author or committer isn't the bot. A run with nothing to update on a clean
//    bump leaves the status the last run set. The two are swapped with add_labels and remove_labels, so labels outside
//    Status:: stay; Status labels are scoped, so either one replaces any other Status label a person set. Setting it is
//    best effort: a failed label call is logged and doesn't change how the run ends, and when REST drops the status and
//    the GraphQL fallback fails too, the merge request is left with no Status label. No reviewer is requested. The
//    app's sdk-ref:guard job fails every pipeline on the branch except the bot's own (or a merge train) that changes
//    nothing but sdk.ref. A run that fails before it has looked up the merge request (reading SDK main or the bot's
//    user) leaves the label as it was, which is still right, since nothing on the branch changed. The label can read
//    Merge Review after a person spoofs the bot's identity in a commit, or re-runs a clean bump's pipeline: the guard
//    still stops the merge.
//
// Needs APP_SDK_REF_TOKEN (a service account's token: Developer on the app, Reporter on the SDK, api and
// write_repository; masked, hidden, protected), node 26 and git. Reads CI_COMMIT_SHA, CI_SERVER_URL, CI_API_V4_URL,
// CI_PROJECT_URL and CI_PIPELINE_URL; APP_PROJECT (default custom-d/caitlyn/platform/caitlyn) and
// APP_SDK_REF_ASSIGNEE_IDS (comma-separated user ids) are optional.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  BRANCH,
  buildMergeRequest,
  dependencyChanges,
  lockStampChanged,
  mayMergeItself,
  parseCommits,
  relevantPaths,
} from './app-sdk-ref-lib.mjs';

const env = process.env;
const sdk = path.resolve(import.meta.dirname, '..');
const work = path.join(sdk, 'build/app-sdk-ref');
const app = path.join(work, 'app');
const appProject = env.APP_PROJECT || 'custom-d/caitlyn/platform/caitlyn';
const approves = env.APP_SDK_REF_APPROVE === 'true';
const pollMs = Number(env.APP_SDK_REF_POLL_MS) > 0 ? Number(env.APP_SDK_REF_POLL_MS) : 2000;
const LABELS = ['Type::Maintenance', 'Group::Back End', 'Status::In Progress', 'Priority::3'];
// The team's statuses: a bump that merges itself is ready for its approval; any other waits on a person
const READY = 'Status::Merge Review';
const IN_PROGRESS = 'Status::In Progress';
// The one app file the job reads or writes in a checkout; everything else it reads from git's objects
const SPARSE = ['/sdk.ref'];
const SDK_PACKAGES = { sdk: 'typescript/packages/sdk/package.json', 'sdk-core': 'typescript/packages/sdk-core/package.json' };
const LOCK = 'model/model.lock.json';

const log = (line) => console.log(`app:sdk-ref: ${line}`);
const fail = (line) => {
  console.error(`app:sdk-ref: ${line}`);
  process.exit(1);
};

for (const name of ['APP_SDK_REF_TOKEN', 'CI_COMMIT_SHA', 'CI_SERVER_URL', 'CI_API_V4_URL', 'CI_PROJECT_URL']) {
  if (!env[name]) fail(`${name} is not set: this runs in CI, on main, with the bump service account's token`);
}
const to = env.CI_COMMIT_SHA;

// Only git runs, never app code
const run = (cmd, args, { cwd = sdk, allowFail = false } = {}) => {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...env, GIT_TERMINAL_PROMPT: '0' } });
  if (r.status !== 0 && !allowFail) {
    // The token is in the app's remote URL: never print a command line that holds it
    const where = args.some((a) => a.includes(env.APP_SDK_REF_TOKEN)) ? `${cmd} ${args[0]}` : `${cmd} ${args.join(' ')}`;
    throw new Error(`${where} failed (exit ${r.status}): ${(r.stderr || '').replaceAll(env.APP_SDK_REF_TOKEN, '***').trim()}`);
  }
  return { ok: r.status === 0, out: (r.stdout || '').trim() };
};
const git = (args, opts) => run('git', args, opts).out;
const appGit = (args, opts) => run('git', args, { cwd: app, ...opts });
const lines = (text) => text.split('\n').filter(Boolean);

// The GitLab API on the app, as the bot
const appApi = `${env.CI_API_V4_URL}/projects/${encodeURIComponent(appProject)}`;
async function api(method, url, { body, allow = [] } = {}) {
  const res = await fetch(url.startsWith('http') ? url : `${appApi}${url}`, {
    method,
    headers: { 'PRIVATE-TOKEN': env.APP_SDK_REF_TOKEN, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (allow.includes(res.status)) return null;
  if (!res.ok) throw new Error(`${method} ${url}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.status === 204 ? null : res.json();
}
const branchPath = `/repository/branches/${encodeURIComponent(BRANCH)}`;

// 1. Only SDK main's newest commit
const mainHead = git(['ls-remote', 'origin', 'refs/heads/main']).split(/\s+/)[0];
if (mainHead !== to) {
  log(`SDK main is at ${mainHead.slice(0, 8)} now, not ${to.slice(0, 8)}: its own pipeline moves the app there.`);
  process.exit(0);
}

// 2. The bot, and only its own merge request
const me = await api('GET', `${env.CI_API_V4_URL}/user`);
const host = new URL(env.CI_SERVER_URL);
const botEmail = `${me.username}@noreply.${host.host}`;
const [openMr] = await api('GET', `/merge_requests?state=opened&source_branch=${encodeURIComponent(BRANCH)}&target_branch=main`);
if (openMr && openMr.author?.id !== me.id) {
  log(`!${openMr.iid} (${openMr.web_url}) from ${BRANCH} was opened by ${openMr.author?.username ?? 'someone'}, not by this job's bot, so it is left alone: sdk.ref bumps are paused until it is closed or merged.`);
  process.exit(0);
}

const readRef = (ref) => appGit(['rev-parse', ref]).out;
const readPin = (ref) => appGit(['show', `${ref}:sdk.ref`]).out.trim();

// From here on, with the bot's merge request open: a run that throws, at any step, leaves no stale Merge Review behind
// it. It says why, sets Status::In Progress, best effort, and then fails. A run that fails before this point (reading
// SDK main, the bot's user or the open merge request) leaves the label as it was, which is still right: nothing on the
// branch changed
let onBranch = false;
let mr;
try {
  // The app, as little of it as the job needs: every commit (to merge main into the branch), and the trees and files
  // only of the commits it checks out, and of those only sdk.ref
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const remote = `${host.protocol}//oauth2:${env.APP_SDK_REF_TOKEN}@${host.host}/${appProject}.git`;
  run('git', ['clone', '--quiet', '--filter=tree:0', '--no-checkout', '--single-branch', '--branch', 'main', remote, app], { cwd: work });
  appGit(['sparse-checkout', 'set', '--no-cone', ...SPARSE]);
  appGit(['config', 'user.name', me.name || me.username]);
  appGit(['config', 'user.email', botEmail]);

  // The branch counts only with the bot's open merge request; a leftover one is deleted first, when it is the bot's
  const branch = await api('GET', branchPath, { allow: [404] });
  if (branch && openMr) {
    appGit(['fetch', '--quiet', 'origin', `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`]);
    onBranch = true;
    if (await stopUnlessPlain(`origin/${BRANCH}`, { required: true })) await stopWithPerson();
  } else if (branch) {
    // The author email guards against accidents (a person's work left on the branch), not against a forger: anyone
    // who can push may write any author. A forged one only loses that person's own commit
    if (branch.commit?.author_email !== botEmail) {
      fail(`${BRANCH} is left over with no open merge request, and its last commit (${branch.commit?.short_id}) is ${branch.commit?.author_name}'s, not this job's bot's: delete the branch, or open a merge request from it, for the job to go on`);
    }
    await api('DELETE', branchPath);
    log(`deleted the leftover ${BRANCH} (no open merge request; its last commit was the bot's), to start again from app main.`);
  }

  const from = readPin('origin/main');
  const pinned = onBranch ? readPin(`origin/${BRANCH}`) : from;
  if (pinned === to && from === to) {
    log(`the app already builds at ${to.slice(0, 8)}.`);
    // Closed unless the branch carries a person's change, which keeps it open, and In Progress
    if (openMr && !carriesPersonsChange()) await closeMergeRequest();
    else if (openMr) await setStatus(openMr, IN_PROGRESS);
    process.exit(0);
  }

  // 3. Only what changes what the app builds, since the commit already pinned
  const fetchSdk = (sha) => {
    if (run('git', ['cat-file', '-e', `${sha}^{commit}`], { allowFail: true }).ok) return true;
    return run('git', ['fetch', '--quiet', '--depth=1', 'origin', sha], { allowFail: true }).ok;
  };
  if (!fetchSdk(pinned)) await failWithPerson(`the SDK has no commit ${pinned} (the app's sdk.ref): set sdk.ref by hand to an SDK commit`);
  const changed = lines(git(['diff', '--name-only', pinned, to]));
  const relevant = relevantPaths(changed);
  const readJson = (sha, file) => {
    const shown = run('git', ['show', `${sha}:${file}`], { allowFail: true });
    return shown.ok ? JSON.parse(shown.out) : undefined;
  };
  if (changed.includes(LOCK) && lockStampChanged(readJson(pinned, LOCK), readJson(to, LOCK))) relevant.push(LOCK);
  if (pinned !== to && !relevant.length) {
    log(`nothing since ${pinned.slice(0, 8)} changes what the app builds (${changed.length} file(s), all excluded): no update.`);
    // The status the last run set stands, unless a person has since pushed to the branch, which the guard will fail
    if (carriesPersonsChange()) await setStatus(openMr, IN_PROGRESS);
    process.exit(0);
  }
  if (relevant.length) log(`${relevant.length} file(s) since ${pinned.slice(0, 8)} change what the app builds, such as ${relevant.slice(0, 5).join(', ')}.`);

  // 5. Whether the SDK packages' dependencies changed since the commit app main pins: if so, the lockfile must too
  const after = {};
  for (const [name, file] of Object.entries(SDK_PACKAGES)) after[`@caitlyn-ai/${name}`] = readJson(to, file);
  const before = fetchSdk(from) ? Object.fromEntries(Object.entries(SDK_PACKAGES).map(([name, file]) => [`@caitlyn-ai/${name}`, readJson(from, file)])) : null;
  // A pin it can't read counts as changed: a person checks the lockfile
  const dependencies = before ? dependencyChanges(before, after) : null;
  const depsChanged = dependencies === null || dependencies.length > 0;
  if (depsChanged) log(dependencies ? `the SDK packages' dependencies changed (${dependencies.map((d) => [d.field, d.name].filter(Boolean).join(' ')).join(', ')}): the lockfile is left to a person, and auto-merge isn't set.` : `the SDK at ${from.slice(0, 8)} can't be read to compare dependencies: auto-merge isn't set.`);

  // 4. The branch: the bot's open one with app main merged in, or a new one from app main. Only git runs on it.
  /**
   * sdk.ref, the one file the job reads from the branch and writes on it, must be a plain file: a symlink (mode 120000)
   * would turn the read into one of any path, and the write into one to any path this protected job can reach, such as
   * the clone's .git/config. With `required` (the branch as a person may have left it), missing stops the job too: a
   * person deleted it, and the job can't tell what the branch pins. Otherwise missing is fine: the write makes it. When
   * it stops, it logs, comments once, and says stop.
   */
  async function stopUnlessPlain(ref, { required = false } = {}) {
    const entries = lines(appGit(['ls-tree', ref, '--', 'sdk.ref']).out);
    if (required && !entries.length) {
      log(`sdk.ref is missing on ${BRANCH}, so the job writes nothing: restore it as a plain file for the job to go on.`);
      await commentOnce(
        `missing ${readRef(ref)}`,
        `sdk.ref is missing on the branch \`${BRANCH}\`, so the SDK's \`app:sdk-ref\` job wrote nothing. Close this merge request and delete the branch: the next SDK merge that changes what the app builds opens a fresh bump from app main. A change to the app goes in a merge request of your own.`,
      );
      return true;
    }
    const notPlain = entries
      .map((line) => {
        const [meta, name] = line.split('\t');
        return { name, mode: meta.split(' ')[0] };
      })
      .filter(({ mode }) => mode !== '100644');
    if (!notPlain.length) return false;
    const named = notPlain.map(({ name, mode }) => `${name} (mode ${mode})`).join(', ');
    log(`${BRANCH} has ${named}, not a plain file, so the job writes nothing: make it a plain file for the job to go on.`);
    await commentOnce(
      `not-plain ${readRef(ref)}`,
      `\`${BRANCH}\` has ${named}, not a plain file, so the SDK's \`app:sdk-ref\` job wrote nothing. Close this merge request and delete the branch: the next SDK merge that changes what the app builds opens a fresh bump from app main. A change to the app goes in a merge request of your own.`,
    );
    return true;
  }

  /** One comment on the bot's merge request per key: a later run with the same key adds none. */
  async function commentOnce(key, text) {
    if (!openMr) return;
    const marker = `<!-- app-sdk-ref ${key} -->`;
    const notes = await api('GET', `/merge_requests/${openMr.iid}/notes?per_page=100&sort=desc&order_by=created_at`);
    if (notes.some((note) => note.body?.includes(marker))) return;
    await api('POST', `/merge_requests/${openMr.iid}/notes`, { body: { body: `${text}\n\n${marker}` } });
  }
  const conflictComment = (files) =>
    commentOnce(
      `conflict ${readRef(`origin/${BRANCH}`)}`,
      `App main can't be merged into \`${BRANCH}\`: it conflicts in ${files.map((f) => `\`${f}\``).join(', ')}, which a person changed on this branch. The SDK's \`app:sdk-ref\` job changed nothing. Move that change to a merge request of your own from app main that sets \`sdk.ref\`, then either revert it on this branch while this merge request is open: that push's pipeline fails too, and the next SDK merge that changes what the app builds updates the branch, and that pipeline is the bot's. Or close this one and delete the branch: the next SDK merge that changes what the app builds opens a fresh bump from app main.`,
    );
  if (onBranch) {
    appGit(['checkout', '--quiet', '-B', BRANCH, `origin/${BRANCH}`]);
    const merge = appGit(['merge', '--no-edit', '--no-ff', 'origin/main'], { allowFail: true });
    if (!merge.ok) {
      const conflicts = lines(appGit(['diff', '--name-only', '--diff-filter=U']).out);
      // sdk.ref is written below, so main's is as good a base as any; the lockfile is a person's, so it isn't resolved
      const others = conflicts.filter((f) => f !== 'sdk.ref');
      if (!conflicts.length || others.length) {
        appGit(['merge', '--abort'], { allowFail: true });
        await conflictComment(others.length ? others : ['(no file named: see the job log)']);
        // Passes: SDK main shouldn't go red over an app branch; the comment says what a person does
        log(`merging app main into ${BRANCH} conflicts in ${others.join(', ') || 'something other than a file'}: left for a person, nothing changed.`);
        await stopWithPerson();
      }
      appGit(['checkout', '--theirs', '--', ...conflicts]);
      appGit(['add', '--', ...conflicts]);
      appGit(['commit', '--quiet', '--no-edit']);
    }
  } else appGit(['checkout', '--quiet', '-B', BRANCH, 'origin/main']);

  if (await stopUnlessPlain('HEAD')) await stopWithPerson();
  const writePlain = (file, text) => {
    fs.rmSync(path.join(app, file), { force: true });
    fs.writeFileSync(path.join(app, file), text, { flag: 'wx' });
  };

  writePlain('sdk.ref', `${to}\n`);
  appGit(['add', '--', 'sdk.ref']);
  if (lines(appGit(['diff', '--cached', '--name-only']).out).length) {
    appGit(['commit', '--quiet', '-m', `chore(sdk): build the app's SDK at SDK ${to.slice(0, 8)}`, '-m', `${env.CI_PROJECT_URL}/-/commit/${to}`]);
  }
  const head = readRef('HEAD');

  // What the merge request changes, against app main
  const paths = lines(appGit(['diff', '--name-only', 'origin/main...HEAD']).out);
  if (!paths.length) {
    log('the branch changes nothing against app main.');
    if (openMr) await closeMergeRequest();
    process.exit(0);
  }
  const pushed = head !== (onBranch ? readRef(`origin/${BRANCH}`) : '');
  if (pushed) {
    // Never forced: someone else's push in the meantime fails this, and the job's retry starts again from it
    appGit(['push', '--quiet', 'origin', `HEAD:refs/heads/${BRANCH}`]);
    log(`pushed ${head.slice(0, 8)} to ${BRANCH}.`);
  }
  // A run that pushed nothing (a retry, with the branch already at this SDK commit) would arm whatever is the head:
  // never a person's, which the guard fails, since auto-merge is only ever bound to a commit this job pushed
  const personsHead = !pushed && carriesPersonsChange();

  // 6. The description
  let changes = null;
  if (fetchSdk(from)) {
    // History back to the commit app main pins: deepen, never unshallow
    for (let i = 0; i < 20 && !run('git', ['merge-base', '--is-ancestor', from, to], { allowFail: true }).ok; i++) {
      if (!run('git', ['fetch', '--quiet', '--deepen=200', 'origin', 'main'], { allowFail: true }).ok) break;
    }
    const isAncestor = run('git', ['merge-base', '--is-ancestor', from, to], { allowFail: true }).ok;
    if (isAncestor) changes = parseCommits(git(['log', '--first-parent', '--format=%H%x1f%P%x1f%s%x1f%b%x1e', `${from}..${to}`]));
  }
  const { title, description } = buildMergeRequest({
    from,
    to,
    date: new Date().toISOString().slice(0, 10),
    sdkUrl: env.CI_PROJECT_URL,
    changes,
    dependencies,
    paths,
    approves,
    pipelineUrl: env.CI_PIPELINE_URL,
  });

  // Whole positive numbers only ("0x10" and "1e1" are not user ids), each once
  const assignees = [
    ...new Set(
      (env.APP_SDK_REF_ASSIGNEE_IDS ?? '')
        .split(',')
        .map((id) => id.trim())
        .filter((id) => /^[1-9]\d*$/.test(id))
        .map(Number),
    ),
  ];
  if (openMr) {
    // A Draft stays a Draft: a person made it one. The assignees are added again, as when it was opened, to whoever is
    // assigned now, so a merge request opened before APP_SDK_REF_ASSIGNEE_IDS was set gets them too, and a person who
    // took it on stays assigned
    const body = { title: openMr.draft ? `Draft: ${title}` : title, description };
    // Only when GitLab said who is assigned: sending ours alone would drop a person it didn't name
    if (Array.isArray(openMr.assignees)) {
      const current = openMr.assignees.map((a) => a.id);
      const merged = [...new Set([...current, ...assignees])];
      if (merged.length !== current.length) body.assignee_ids = merged;
    }
    mr = await api('PUT', `/merge_requests/${openMr.iid}`, { body });
    log(`updated !${mr.iid}.`);
  } else {
    mr = await api('POST', '/merge_requests', {
      body: { source_branch: BRANCH, target_branch: 'main', title, description, labels: LABELS.join(','), assignee_ids: assignees, remove_source_branch: true, squash: true },
    });
    log(`opened !${mr.iid}: ${mr.web_url}`);
    // Best effort, as for the status: a label it can't add never stops the bump being armed
    try {
      await ensureLabels(mr);
    } catch (error) {
      log(`labels not all added to !${mr.iid}: ${error.message}`);
    }
  }

  // 7. Auto-merge only while it changes nothing but sdk.ref, and only on the commit this job pushed. The status label
  // says the same: Status::Merge Review while auto-merge is set, so the bump is ready for its approval, and Status::In
  // Progress whenever it isn't
  if (mayMergeItself(paths) && !depsChanged && !mr.draft && !personsHead) {
    if (!(await waitForHead(mr.iid, head))) {
      await setStatus(mr, IN_PROGRESS);
      process.exit(0);
    }
    // An error here is the outer catch's: not armed, so an earlier run's Merge Review doesn't stay
    if (approves) await api('POST', `/merge_requests/${mr.iid}/approve`, { body: { sha: head }, allow: [401] });
    // 409: the head moved between the wait and this call, so this commit is no longer the one to merge
    const armed = await api('POST', `/merge_trains/merge_requests/${mr.iid}`, { body: { auto_merge: true, sha: head }, allow: [409] });
    if (armed === null) log(`!${mr.iid}'s head moved off ${head.slice(0, 8)} before auto-merge was set: not set; a person, or the next SDK merge, takes it on.`);
    else log(`set auto-merge on ${head.slice(0, 8)}: it joins the merge train when its pipeline passes${approves ? '' : ' and a person approves it'}.`);
    await setStatus(mr, armed === null ? IN_PROGRESS : READY);
  } else {
    const current = await api('GET', `/merge_requests/${mr.iid}`);
    if (current.merge_when_pipeline_succeeds && current.merge_user?.id === me.id) {
      await api('POST', `/merge_requests/${mr.iid}/cancel_auto_merge`, { allow: [409] });
      log('cancelled the auto-merge it had set: the merge request now changes more than sdk.ref.');
    }
    const why = [
      ...(mayMergeItself(paths) ? [] : [`it changes ${paths.join(', ')}`]),
      ...(depsChanged ? ['the lockfile needs a person'] : []),
      ...(mr.draft ? ['it is a Draft'] : []),
      ...(personsHead ? [`this run pushed nothing, and the head, ${head.slice(0, 8)}, is a person's change`] : []),
    ];
    log(`not setting auto-merge: ${why.join('; ')}.`);
    await setStatus(current, IN_PROGRESS);
  }
} catch (error) {
  log(`failed: ${error.message}`);
  const target = mr ?? openMr;
  if (target) await setStatus(target, IN_PROGRESS);
  throw error;
}

/**
 * Gives the merge request one of the two statuses this job sets, swapping out the other: add_labels and remove_labels
 * leave the labels outside Status:: a person set. A status REST doesn't keep is added through GraphQL, as on creation.
 * Best effort: a label call that fails is logged and never changes how the run ends, or hides why it stopped.
 */
async function setStatus(target, status) {
  const other = status === READY ? IN_PROGRESS : READY;
  const labels = target.labels ?? [];
  if (labels.includes(status) && !labels.includes(other)) return;
  try {
    const updated = await api('PUT', `/merge_requests/${target.iid}`, { body: { add_labels: status, remove_labels: other } });
    log(`labelled !${target.iid} ${status}.`);
    await ensureLabels(updated, [status]);
  } catch (error) {
    log(`status not set on !${target.iid} (${status}): ${error.message}`);
  }
}

/**
 * GitLab takes a moment to see a push: wait, up to 30 polls, until the merge request's head is the commit pushed.
 * When the branch itself has moved on (someone pushed after this job), it returns false: that commit isn't this job's
 * to arm. A merge request that never catches up fails the job.
 */
async function waitForHead(iid, sha) {
  let current;
  for (let i = 0; i < 30; i++) {
    current = await api('GET', `/merge_requests/${iid}`);
    if (current.sha === sha) return true;
    const now = await api('GET', branchPath);
    if (now.commit?.id !== sha) {
      log(`${BRANCH} moved to ${String(now.commit?.id).slice(0, 8)} after this job pushed ${sha.slice(0, 8)}: auto-merge not set.`);
      return false;
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  await failWithPerson(`!${iid} still doesn't show ${sha.slice(0, 8)} as its head after 30 checks: auto-merge not set`, current);
}

/**
 * Whether the bot's open branch, as this run read it, carries a person's change: anything besides sdk.ref since it
 * left app main (three dots, so app main moving on doesn't count), or a last commit that isn't the bot's: one whose
 * author or committer is someone else (a hand edit of sdk.ref, a merge of main from the web, a rebase from the web,
 * which keeps the bot as author and makes the person the committer). The bot's own commits and merges set both. The
 * app's guard fails such a branch's pipelines.
 */
function carriesPersonsChange() {
  if (!onBranch) return false;
  const others = lines(appGit(['diff', '--name-only', `origin/main...origin/${BRANCH}`]).out).some((f) => f !== 'sdk.ref');
  return others || appGit(['log', '-1', '--format=%ae%n%ce', `origin/${BRANCH}`]).out.split('\n').some((email) => email !== botEmail);
}

/**
 * Stops the run where a person has to act on the branch (a missing or non-plain sdk.ref, a merge conflict): the job
 * changes nothing, so the open merge request, if any, is labelled Status::In Progress, as the guard will fail it.
 */
async function stopWithPerson() {
  if (openMr) await setStatus(openMr, IN_PROGRESS);
  process.exit(0);
}

/**
 * Fails the run: says why first, in the log, then labels the merge request, if any, Status::In Progress (it isn't
 * armed), then fails with the same reason, so a label call that fails can't hide it.
 */
async function failWithPerson(reason, target = openMr) {
  log(reason);
  if (target) await setStatus(target, IN_PROGRESS);
  fail(reason);
}

/** REST drops some group labels on this app: add back any that didn't stick, through GraphQL, logging any error. */
async function ensureLabels(created, wanted = LABELS) {
  const missing = wanted.filter((label) => !(created.labels ?? []).includes(label));
  for (const label of missing) {
    const [found] = (await api('GET', `/labels?search=${encodeURIComponent(label)}&include_ancestor_groups=true`)).filter((l) => l.name === label);
    if (!found) {
      log(`label ${label} not found in the app: not added.`);
      continue;
    }
    const gid = `gid://gitlab/${found.is_project_label ? 'ProjectLabel' : 'GroupLabel'}/${found.id}`;
    const query = `mutation { mergeRequestSetLabels(input: {projectPath: ${JSON.stringify(appProject)}, iid: "${created.iid}", labelIds: [${JSON.stringify(gid)}], operationMode: APPEND}) { errors } }`;
    const answer = await api('POST', `${env.CI_API_V4_URL.replace(/\/api\/v4$/, '')}/api/graphql`, { body: { query } });
    const errors = [...(answer?.errors ?? []).map((e) => e.message), ...(answer?.data?.mergeRequestSetLabels?.errors ?? [])];
    if (errors.length) log(`label ${label} not added: ${errors.join('; ')}`);
  }
}

/** Closes the bot's open merge request, which app main has caught up with, with a note, and deletes its branch. */
async function closeMergeRequest() {
  // Only the branch this run checked: a push since then is someone's work, and it stays, with its merge request
  if (onBranch) {
    const checked = readRef(`origin/${BRANCH}`);
    const now = await api('GET', branchPath, { allow: [404] });
    if (now && now.commit?.id !== checked) {
      log(`${BRANCH} moved to ${String(now.commit?.id).slice(0, 8)} since this run read ${checked.slice(0, 8)}: !${openMr.iid} and its branch are left as they are.`);
      // A person pushed: the guard will fail the merge request's pipeline
      await setStatus(openMr, IN_PROGRESS);
      return;
    }
  }
  await api('POST', `/merge_requests/${openMr.iid}/notes`, { body: { body: `App main already builds at SDK ${to.slice(0, 8)}, so this has nothing left to do: closing it.` } });
  await api('PUT', `/merge_requests/${openMr.iid}`, { body: { state_event: 'close' } });
  await api('DELETE', branchPath, { allow: [404] });
  log(`closed !${openMr.iid} and deleted ${BRANCH}: app main already has it.`);
}
