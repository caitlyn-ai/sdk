// The release job's prepare step (.releaserc.yml, after the version check): stages the stable channel's generated
// code that the stamp-version job wrote (scripts/stamp-stable.sh), so the release commit carries it, deletions
// included. The job's artifacts bring the regenerated files over the checkout, but an artifact can't remove a file,
// so build/stable-removed.txt lists the generated files the stable channel no longer has (an experimental
// operation's), and this deletes them. @semantic-release/git then commits the index with its assets.
//
//   node scripts/release-stage.mjs      (in the release job; locally it changes nothing without the artifacts)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { GENERATED, root } from './model-channel.mjs';

const list = path.join(root, 'build/stable-removed.txt');
const removed = fs.existsSync(list) ? fs.readFileSync(list, 'utf8').split('\n').filter(Boolean) : [];
// Every path first: a list naming anything outside the generated code deletes nothing
const outside = removed.filter((file) => !GENERATED.some((g) => file === g || file.startsWith(`${g}/`)));
if (outside.length) {
  console.error(`release-stage: ${outside.join(', ')} is not generated code, so the release deletes nothing (build/stable-removed.txt)`);
  process.exit(1);
}
for (const file of removed) fs.rmSync(path.join(root, file), { force: true });
// The generated paths this checkout has, on disk or in git (a path git doesn't know would fail the add)
const paths = GENERATED.filter((g) => fs.existsSync(path.join(root, g)) || execFileSync('git', ['ls-files', '--', g], { cwd: root, encoding: 'utf8' }).trim());
if (paths.length) execFileSync('git', ['add', '-A', '--', ...paths], { cwd: root, stdio: 'inherit' });
const staged = execFileSync('git', ['diff', '--cached', '--name-only', '--', ...paths], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
console.log(staged.length ? `release-stage: the stable channel's generated code, ${staged.length} file(s), ${removed.length} of them removed` : "release-stage: the generated code is main's (no experimental operation)");
