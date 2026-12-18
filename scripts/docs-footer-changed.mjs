#!/usr/bin/env node
// Does build.caitlyn.ai need rebuilding for caitlyn.ai's footer? For a footer refresh (FOOTER_REFRESH, docs:footer-check
// in .gitlab-ci.yml): compares the footer in Storyblok (STORYBLOK_TOKEN) with the one the live site published at
// /caitlyn-footer.json (the docs kit's footerRefreshNeeded), and says which.
//
//   node scripts/docs-footer-changed.mjs
//     exit 0   rebuild: the footers differ, or the live site has none to compare with (a 404)
//     exit 10  nothing to rebuild: the live site shows that footer
//     exit 11  nothing to rebuild, because Storyblok or the live copy can't be read (any other status, a body that
//              isn't JSON, a network error or a timeout; with a warning on stderr)
//     other    the check itself failed
//
//   node scripts/docs-footer-changed.mjs --stop-unless-changed
//     for docs:build in a footer refresh's child: exit 0 while the footers still differ, keeping Storyblok's footer
//     at build/footer-refresh-expected.json (EXPECTED, outside build/docs, which the build empties); otherwise
//     (another refresh published this footer since the child was planned, or either can't be read) leaves
//     build/docs/footer-refresh-skipped (SKIPPED, saying why) for docs:publish and docs:knowledge-base, and exits 12
//     (amber)
//
//   node scripts/docs-footer-changed.mjs --check-built
//     for docs:build in a footer refresh's child, once built: exit 0 when the site's caitlyn-footer.json is the
//     footer --stop-unless-changed kept; otherwise (the build couldn't read Storyblok and fell back to the saved copy,
//     or read a different footer) leaves SKIPPED and exits 12. Fails, red, when either file is missing.
//
//   node scripts/docs-footer-changed.mjs --pipeline <file>
//     also writes the child pipeline docs:footer-refresh starts (childPipeline, below): this repository's own
//     .gitlab-ci.yml with FOOTER_REFRESH, to build and publish, when the footer changed; one job that does nothing
//     otherwise. Exits 0 once written, whether or not the footer changed; 11 when Storyblok can't be read (written,
//     to do nothing, and docs:footer-check shows amber); anything else, written or not, is a failed check.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { canonicalJson, footerRefreshNeeded } from '../docs/kit/src/footer/storyblok.mjs';
import { LIVE_URL } from './docs-sitemap.mjs';

export const UNCHANGED = 10;
export const UNREADABLE = 11;
/** A footer refresh's child stops: docs:build, docs:publish and docs:knowledge-base show amber, and nothing is published */
export const SKIP = 12;
/** Where docs:build says why it stopped, for docs:publish (an artifact) */
export const SKIPPED = 'build/docs/footer-refresh-skipped';
/** The footer --stop-unless-changed read from Storyblok, which --check-built compares the build's with */
export const EXPECTED = 'build/footer-refresh-expected.json';
/** The footer a build put on the site */
export const BUILT = 'build/docs/site/caitlyn-footer.json';

/** The child pipeline for a footer that changed (`build`) or didn't. */
export function childPipeline(build) {
  if (build) {
    // This repository's pipeline, in which FOOTER_REFRESH leaves toolchain, model:version-check, docs:build,
    // docs:publish and docs:knowledge-base, with the refresh's own steps: keys given here are merged into the included jobs (arrays replaced)
    return [
      "# A footer refresh's child pipeline (docs:footer-check): caitlyn.ai's footer changed, so build and publish.",
      'include:',
      '  - local: .gitlab-ci.yml',
      'variables:',
      "  FOOTER_REFRESH: 'true'",
      '# Builds only while this commit is main\'s head and the footer still differs from the live one; once built, checks',
      '# that the site shows the footer that check read (not the saved copy) and that the commit is still the head',
      '# (scripts/docs-footer-current.mjs, scripts/docs-footer-changed.mjs); when any stops it (exit ' + SKIP + ', amber),',
      `# it leaves ${SKIPPED}, kept with its artifacts, for docs:publish and docs:knowledge-base`,
      'docs:build:',
      '  script:',
      '    - node scripts/docs-footer-current.mjs',
      '    - node scripts/docs-footer-changed.mjs --stop-unless-changed',
      '    - scripts/docs-build.sh',
      '    - node scripts/docs-footer-changed.mjs --check-built',
      '    - node scripts/docs-footer-current.mjs',
      '  allow_failure:',
      `    exit_codes: [${SKIP}]`,
      '  artifacts:',
      '    when: always',
      '# Publishes nothing when docs:build stopped: amber, so its deployment is recorded as failed, never as what',
      '# docs/production shows',
      'docs:publish:',
      '  script:',
      `    - 'if [ -f ${SKIPPED} ]; then cat ${SKIPPED}; exit ${SKIP}; fi'`,
      '    - !reference [.docs-publish, script]',
      '  allow_failure:',
      `    exit_codes: [${SKIP}]`,
      "# Sends the pages after this child's publish (main's own docs:publish fails as outdated then, and skips it); not",
      '# when docs:build stopped, as nothing was published: amber, as docs:publish',
      'docs:knowledge-base:',
      '  script:',
      `    - 'if [ -f ${SKIPPED} ]; then cat ${SKIPPED}; exit ${SKIP}; fi'`,
      '    - !reference [.docs-knowledge-base-publish, script]',
      '  allow_failure:',
      `    exit_codes: [${SKIP}]`,
      '',
    ].join('\n');
  }
  return [
    "# A footer refresh's child pipeline (docs:footer-check): nothing to build or publish.",
    'footer-unchanged:',
    '  image: node:26-alpine',
    '  variables:',
    '    GIT_STRATEGY: none',
    "    KUBERNETES_EPHEMERAL_STORAGE_REQUEST: '1Gi'",
    '  script:',
    "    - echo 'Nothing to build or publish, as docs:footer-check found (its log says why)'",
    '',
  ].join('\n');
}

/** Leaves SKIPPED, saying why, for the jobs after docs:build, and warns. */
function skip(why) {
  fs.mkdirSync(path.dirname(SKIPPED), { recursive: true });
  fs.writeFileSync(SKIPPED, `${why}\n`);
  console.error(`warning: ${why}`);
  return SKIP;
}

/** --check-built: whether the build put the footer --stop-unless-changed read on the site. */
function checkBuilt() {
  const expected = JSON.parse(fs.readFileSync(EXPECTED, 'utf8'));
  const built = JSON.parse(fs.readFileSync(BUILT, 'utf8'));
  if (canonicalJson(built) === canonicalJson(expected)) {
    console.log("caitlyn.ai footer: the site shows the footer read from Storyblok.");
    return 0;
  }
  return skip(
    "caitlyn.ai footer: the site was built with a footer other than the one read from Storyblok (the build could not read it and used the saved copy), so this footer refresh publishes nothing.",
  );
}

async function main(args) {
  if (args.includes('--check-built')) return checkBuilt();
  const at = args.indexOf('--pipeline');
  const pipeline = at >= 0 ? args[at + 1] : undefined;
  if (at >= 0 && !pipeline) throw new Error('--pipeline needs a file');
  const stop = args.includes('--stop-unless-changed');

  const { needed, unreadable, reason, footer } = await footerRefreshNeeded({ liveUrl: `${LIVE_URL}/caitlyn-footer.json` });
  if (pipeline) fs.writeFileSync(pipeline, childPipeline(needed));
  if (stop && !needed) return skip(`caitlyn.ai footer: ${reason}, so this footer refresh builds and publishes nothing.`);
  if (stop) {
    fs.mkdirSync(path.dirname(EXPECTED), { recursive: true });
    fs.writeFileSync(EXPECTED, `${JSON.stringify(footer, null, 2)}\n`);
  }
  if (unreadable) {
    console.error(`warning: caitlyn.ai footer: ${reason}, so build.caitlyn.ai is not rebuilt.`);
    return UNREADABLE;
  }
  console.log(`caitlyn.ai footer: ${reason}${needed ? ': rebuilding build.caitlyn.ai.' : ': nothing to rebuild.'}`);
  if (pipeline) return 0;
  return needed ? 0 : UNCHANGED;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(await main(process.argv.slice(2)));
