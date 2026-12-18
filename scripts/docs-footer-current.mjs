#!/usr/bin/env node
// Is this commit still main's head? For a footer refresh's child pipeline (its configuration is childPipeline, in
// scripts/docs-footer-changed.mjs), whose docs:build asks before it builds and again before it hands over to
// docs:publish. A refresh builds and publishes the
// commit it started on; once main has moved on, that commit is older than what main's own pipeline builds and
// publishes, with the new footer too (every build reads it from Storyblok), so the refresh stops rather than put an
// older site live.
//   exit 0   still main's head
//   exit 12  main has moved on: leaves build/docs/footer-refresh-skipped (SKIPPED, saying why), which docs:publish
//            reads, and docs:build shows amber
//   other    main's head couldn't be read: the check failed
// Reads main's head with `git ls-remote` against CI_REPOSITORY_URL (the job's own credentials), not the checkout,
// which is a detached copy of this commit.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

import { SKIP, SKIPPED } from './docs-footer-changed.mjs';

const { CI_REPOSITORY_URL: repository, CI_DEFAULT_BRANCH: branch = 'main', CI_COMMIT_SHA: commit } = process.env;
if (!repository || !commit) throw new Error('needs CI_REPOSITORY_URL and CI_COMMIT_SHA (a CI job)');

const listed = execFileSync('git', ['ls-remote', '--', repository, `refs/heads/${branch}`], {
  encoding: 'utf8',
  timeout: 60_000,
  stdio: ['ignore', 'pipe', 'inherit'],
});
const head = listed.split(/\s/)[0];
if (!/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(head ?? '')) throw new Error(`could not read ${branch}'s head (git ls-remote printed ${JSON.stringify(listed.slice(0, 80))})`);

if (head === commit) {
  console.log(`${commit} is still ${branch}'s head: the footer refresh goes on.`);
} else {
  const why = `${branch} has moved on to ${head}, so this footer refresh (${commit}) publishes nothing: ${branch}'s own pipeline publishes the newer commit, with caitlyn.ai's footer as it is now.`;
  fs.mkdirSync('build/docs', { recursive: true });
  fs.writeFileSync(SKIPPED, `${why}\n`);
  console.error(`warning: ${why}`);
  process.exit(SKIP);
}
