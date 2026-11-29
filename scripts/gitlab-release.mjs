// Creates the GitLab release for a beta tag, v<version> (the CI job release:gitlab-beta, on the tag's pipeline):
// named and tagged v<version>, with that beta's own notes (scripts/release-notes.mjs betaNotes: what the Changelog's
// In beta entry and the GitHub pre-release say), released at the tag's date. A release the tag already has is updated
// instead, so running it again is safe. A stable tag's release is semantic-release's (the release job,
// @semantic-release/gitlab), so this leaves it alone.
//
//   node scripts/gitlab-release.mjs <version>                  such as 0.12.0-beta.2 (a leading v is accepted)
//   node scripts/gitlab-release.mjs <version> --notes <file>   with these notes in place of the beta's (the tests)
//
// It uses GITLAB_TOKEN (the release job's project access token) when the job has it, or the job's own token, through
// GitLab's releases API (CI_API_V4_URL, CI_PROJECT_ID).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const version = (args[0] ?? '').replace(/^v/, '');
const notesFile = args[1] === '--notes' ? args[2] : null;
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(version)) {
  console.error(`usage: node scripts/gitlab-release.mjs <version>, such as 0.12.0-beta.2 (got "${args[0] ?? ''}")`);
  process.exit(2);
}
const tag = `v${version}`;
if (!version.includes('-')) {
  console.log(`${tag} is a stable release: semantic-release creates its GitLab release (the release job). Nothing to do.`);
  process.exit(0);
}
const { GITLAB_TOKEN, CI_JOB_TOKEN, CI_API_V4_URL, CI_PROJECT_ID } = process.env;
for (const [name, value] of Object.entries({ CI_API_V4_URL, CI_PROJECT_ID, 'GITLAB_TOKEN or CI_JOB_TOKEN': GITLAB_TOKEN || CI_JOB_TOKEN })) {
  if (!value) {
    console.error(`${name} is not set: this runs in CI, on the beta tag's pipeline`);
    process.exit(2);
  }
}
const headers = { 'Content-Type': 'application/json', ...(GITLAB_TOKEN ? { 'PRIVATE-TOKEN': GITLAB_TOKEN } : { 'JOB-TOKEN': CI_JOB_TOKEN }) };
const releases = `${CI_API_V4_URL}/projects/${encodeURIComponent(CI_PROJECT_ID)}/releases`;

const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
// The tag's own date: an annotated tag's, else its commit's, as a Unix time (git's ISO formats follow the tagger's
// or the runner's time zone), then in UTC: 2026-11-29T04:43:25Z
const unix = git('for-each-ref', '--format=%(if)%(taggerdate)%(then)%(taggerdate:unix)%(else)%(committerdate:unix)%(end)', `refs/tags/${tag}`);
if (!/^\d+$/.test(unix)) {
  console.error(`There is no tag ${tag} in this checkout.`);
  process.exit(1);
}
const releasedAt = new Date(Number(unix) * 1000).toISOString().replace('.000Z', 'Z');
let description;
if (notesFile) {
  description = fs.readFileSync(notesFile, 'utf8');
} else {
  const { betaNotes, sitePages } = await import('./release-notes.mjs');
  description = betaNotes(version, { site: await sitePages() });
}
if (/git\.customd\.com/i.test(description)) {
  console.error(`${tag}'s notes name git.customd.com; not publishing them.`);
  process.exit(1);
}

const body = { name: tag, description, released_at: releasedAt };
const existing = await fetch(`${releases}/${encodeURIComponent(tag)}`, { headers });
if (existing.status !== 200 && existing.status !== 404) {
  console.error(`GET release ${tag}: HTTP ${existing.status} ${await existing.text()}`);
  process.exit(1);
}
const res =
  existing.status === 200
    ? await fetch(`${releases}/${encodeURIComponent(tag)}`, { method: 'PUT', headers, body: JSON.stringify(body) })
    : await fetch(releases, { method: 'POST', headers, body: JSON.stringify({ ...body, tag_name: tag }) });
if (!res.ok) {
  console.error(`${existing.status === 200 ? 'Updating' : 'Creating'} release ${tag}: HTTP ${res.status} ${await res.text()}`);
  process.exit(1);
}
console.log(`${existing.status === 200 ? 'Updated' : 'Created'} the GitLab release ${tag}, released ${releasedAt}, with its own notes (${description.split('\n').length} lines).`);
