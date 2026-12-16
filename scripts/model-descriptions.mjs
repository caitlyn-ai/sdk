// Fails when the model would give a generated docs page a meta description the docs build refuses: under 110 or over
// 160 characters, or with a problem descriptionProblems names (scripts/docs-descriptions.mjs). A description is a
// template around the thing's own one line, its summary in the app's Smithy model, so a summary of a few words ("Gets
// an X.") gives one too short to fit any form. model:main (scripts/model-main.sh) runs this before its suites and
// commits nothing when it fails, so such a model stops there, with the summary named, and never turns docs:build or
// docs:publish red on main: lengthen the summary in the app's model, then run model:main again.
//   node scripts/model-descriptions.mjs   (reads build/model/model.json, from scripts/prepare-model.mjs, and docs/cli/tree.json)
import { pathToFileURL } from 'node:url';
import { ERROR_CODES, ROUTING_CODES } from '../docs/error-codes.mjs';
import { cliExamples, cliPages, commandsByOperation, loadCli } from './docs-cli.mjs';
import { describePages, isCliGroup, summaryLine } from './docs-descriptions.mjs';
import { DESCRIPTION_MAX } from '../docs/kit/src/seo/sitemap.mjs';
import { kebab, loadModel } from './docs-model.mjs';
import { referencePages } from './docs-reference.mjs';

/**
 * The generated pages whose description the docs build would refuse, as [{ page, name, summary, from, problem }]:
 * `summary` is the one line the description is built from, and `from` where to lengthen it. The pages are the ones the
 * build generates from the model and the CLI's description of itself (each SDK operation, HTTP API operation, type,
 * error code, helper and CLI command), with the same kinds the build gives them.
 */
export function modelDescriptionProblems(ast, cli) {
  return modelPages(ast, cli).problems;
}

/** The generated pages, each with its description (`description`), and the problems with them. */
export function modelPages(ast, cli) {
  const reference = referencePages(ast, { cli: { examples: cliExamples(cli.tree), commands: commandsByOperation(cli.tree) } });
  const ops = [...reference.ops, ...reference.apiOnly];
  const opDocs = new Map(ops.map((o) => [o.name, o.doc ?? '']));
  const pages = [
    // The SDK reference is served at /sdk/ (scripts/docs-build.mjs moves it there from reference/)
    ...reference.pages.map((p) => ({ ...p, slug: p.slug.replace(/^reference\//, 'sdk/'), source: 'the model', kind: p.group === 'errors' ? 'errors' : p.group === 'types' ? 'types' : 'reference' })),
    // The HTTP API reference's operation pages (scripts/docs-api.mjs) need only their method and path for this
    ...ops
      .filter((o) => o.http)
      .map((o) => ({ slug: `api/${kebab(o.name)}`, title: o.name, source: 'the model', kind: 'api', metadata: {}, operation: { name: o.name, http: { method: o.http.method, path: `/api${o.http.uri}` } } })),
    ...cliPages(cli, { errorCodes: ERROR_CODES }),
  ];
  const bySlug = new Map(pages.map((p) => [`${p.slug || 'index'} (generated)`, p]));
  const problems = describePages(pages, { opDocs }).map(({ where, problem }) => ({ page: where.replace(/ \(generated\)$/, ''), problem, ...line(bySlug.get(where), opDocs) }));
  return { pages, problems };
}

const MODEL = "the app's Smithy model";
/** The one line a generated page's description is built from, and where it is written. */
function line(p, opDocs) {
  if (!p) return { name: '', summary: '', from: '' };
  const opName = p.operation?.name ?? (p.removed ? p.subtitle : undefined);
  if (p.kind === 'errors') {
    const text = ERROR_CODES[p.title] ?? ROUTING_CODES[p.title];
    return { name: p.title, summary: text?.meaning ?? '', from: 'docs/error-codes.mjs' };
  }
  // A summary is the first sentence of the documentation, as the templates take it
  if (p.kind === 'types') return { name: p.title, summary: summaryLine(p.about?.doc ?? ''), from: MODEL };
  if (opName && (p.kind === 'api' || p.kind === 'reference')) return { name: opName, summary: summaryLine(opDocs.get(opName) ?? ''), from: MODEL };
  if (p.kind === 'reference' && p.helper) return { name: p.title, summary: p.about?.summary ?? '', from: 'docs/helpers.json' };
  if (p.kind === 'cli' && p.cliPath) {
    const ops = p.metadata?.operations ?? [];
    const group = isCliGroup(p);
    // A command that is its operation's one command, or one of several, says what it does in the operation's words
    // or its own: report the operation's summary, which is in the model, so the advice (shorten, lengthen) is about
    // the line the description is built on most often
    if (!group && ops.length === 1) {
      const summary = summaryLine(opDocs.get(ops[0]) ?? '');
      // Too long for its shortest form (the command as its subject), the page fell back to the CLI's own line:
      // the fix is to shorten the summary, whatever the CLI's line gave
      const long = [...`${p.title} ${summary}`].length > DESCRIPTION_MAX;
      return { name: `${p.title} (${ops[0]})`, summary, from: `${MODEL} (${ops[0]}), or cli/naming.yaml`, long };
    }
    return { name: p.title, summary: p.about?.summary ?? '', from: group || !ops.length ? 'cli/naming.yaml' : `${MODEL} (${ops.join(', ')}), or cli/naming.yaml` };
  }
  return { name: p.title ?? p.slug, summary: '', from: 'scripts/docs-descriptions.mjs' };
}

/** What to do to the summary, for a problem descriptionProblems names. */
function fix(problem) {
  if (/under \d+/.test(problem)) return 'Lengthen the summary';
  if (/over \d+/.test(problem)) return 'Shorten the summary, or end its first clause with a full stop, a colon or a semicolon so it can be cut there,';
  if (/a dash/.test(problem)) return 'Use a colon, a comma or a full stop for the dash in the summary';
  if (/more than one colon/.test(problem)) return 'Make one of the colons in the summary a full stop or a comma';
  return 'Reword the summary';
}

/** The job's message: each page, its name, its summary and its length, and where to lengthen it. */
export function report(problems) {
  const items = problems.map(({ page, name, summary, from, problem, long }) => {
    const length = [...summary].length;
    const said = problem.charAt(0).toUpperCase() + problem.slice(1);
    return `  ${name || page} (/${page}/): its summary is ${length} characters, "${summary}". ${said}. ${fix(long ? `over ${DESCRIPTION_MAX}` : problem)} in ${from}.`;
  });
  return (
    `model-descriptions: ${problems.length} docs page${problems.length === 1 ? '' : 's'} would get a meta description the docs build refuses ` +
    `(110 to 160 characters, scripts/docs-descriptions.mjs), so this model would turn docs:build and docs:publish red on main:\n${items.join('\n')}\n` +
    `A summary is the first sentence of the shape's documentation in the app's Smithy model. Fix each one there (app ` +
    `#3475 adds a lint for it), then run model:main again. A description is never padded, and is cut only at a clause.`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = modelDescriptionProblems(loadModel(), loadCli());
  if (problems.length) {
    console.error(report(problems));
    process.exit(1);
  }
  console.log("model-descriptions: every page the model and the CLI generate gets a meta description of 110 to 160 characters");
}
