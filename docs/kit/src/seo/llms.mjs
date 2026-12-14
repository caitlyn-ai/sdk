// llms.txt (llmstxt.org), the index a docs site gives AI tools: the site's name, a summary as a quote, then a section
// per part of the site, each page a link to its Markdown copy with a line on what it covers. One file: a site publishes
// no llms-full.txt, which isn't part of the format. It is for both Caitlyn docs sites: build.caitlyn.ai writes its
// llms.txt with llmsTxt and checks it with llmsLinkProblems, and docs.caitlyn.ai is to follow.
import fs from 'node:fs';
import path from 'node:path';

/** One entry's line: `- [title](url): description`. A description of '' still gets its colon, so an entry reads the
 * same whether or not its page says what it covers; with none at all (undefined or null) the line is the link alone.
 * Each of `children` follows, indented under it. */
const entryLines = (e, indent = '') => [`${indent}- [${e.title}](${e.url})${e.description == null ? '' : `: ${e.description}`}`, ...(e.children ?? []).flatMap((c) => entryLines(c, `${indent}  `))];

/**
 * llms.txt for a site: `title`, the H1; `summary`, the lines of the quote under it; `sections`, each
 * { heading, entries: [{ title, url, description?, children? }] }, in order, each heading written even when it has no
 * entries. `url` is the entry's Markdown copy (or another llms.txt, or a feed), in full.
 */
export function llmsTxt({ title, summary = [], sections = [] }) {
  return [`# ${title}`, '', ...summary.map((l) => `> ${l}`), '', ...sections.flatMap((s) => [`## ${s.heading}`, '', ...s.entries.flatMap((e) => entryLines(e)), ''])].join('\n');
}

/**
 * The problems with the llms.txt at `file` (its path under `site`, the built site), as strings: each link on the site
 * (`base`, without a trailing slash) must be a Markdown copy or another .txt file the site publishes, so what it indexes
 * is read as Markdown, never as HTML. `allow` lists other paths it may link to (a feed, say), each with its leading
 * slash; they must exist too. Links to other hosts are left alone.
 */
export function llmsLinkProblems({ site, base, file = 'llms.txt', allow = [] }) {
  const problems = [];
  const text = fs.readFileSync(path.join(site, file), 'utf8');
  for (const m of text.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)) {
    if (!m[1].startsWith(`${base}/`)) continue;
    const rel = m[1].slice(base.length + 1);
    if ((!allow.includes(`/${rel}`) && !/\.(md|txt)$/.test(rel)) || !fs.existsSync(path.join(site, rel))) problems.push(`links ${m[1]}, which is not a Markdown copy the site publishes`);
  }
  return problems;
}
